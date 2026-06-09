import { Router, Request, Response } from 'express';
import { prisma } from '@bd-crm/database';
import { logger } from '../../lib/logger';
import { checkAndAutoMoveStage } from '../automation/stageRules.service';
import { notifyEmailOpened } from '../integrations/slack.service';

const router = Router();

// 1x1 transparent GIF pixel
const PIXEL = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');

router.get('/open/:trackingId', async (req: Request, res: Response) => {
  const { trackingId } = req.params;
  try {
    const log = await prisma.emailLog.findFirst({ where: { trackingId: trackingId! } });
    if (log && !log.openedAt) {
      await prisma.emailLog.update({ where: { id: log.id }, data: { openedAt: new Date() } });
      checkAndAutoMoveStage(log.leadId, log.tenantId, 'opened').catch(() => {});
      // Slack: hot lead alert
      prisma.lead.findUnique({ where: { id: log.leadId }, select: { firstName: true, lastName: true, company: true } })
        .then((lead) => lead && notifyEmailOpened(log.tenantId, `${lead.firstName} ${lead.lastName}`, lead.company ?? '', log.subject))
        .catch(() => {});
    }
  } catch (err) {
    logger.error('Tracking open failed', err);
  }
  res.set('Content-Type', 'image/gif');
  res.set('Cache-Control', 'no-store, no-cache');
  res.send(PIXEL);
});

router.get('/click/:trackingId', async (req: Request, res: Response) => {
  const { trackingId } = req.params;
  const url = req.query['url'] as string | undefined;

  try {
    const log = await prisma.emailLog.findFirst({ where: { trackingId: trackingId! } });
    if (log && !log.clickedAt) {
      await prisma.emailLog.update({ where: { id: log.id }, data: { clickedAt: new Date(), clickUrl: url } });
      checkAndAutoMoveStage(log.leadId, log.tenantId, 'clicked').catch(() => {});
    }
  } catch (err) {
    logger.error('Tracking click failed', err);
  }

  if (url) {
    res.redirect(decodeURIComponent(url));
  } else {
    res.status(204).send();
  }
});

// Public unsubscribe endpoint — no auth
router.get('/unsubscribe/:token', async (req: Request, res: Response) => {
  const { token } = req.params;
  try {
    const existing = await prisma.emailUnsubscribe.findUnique({ where: { token: token! } });
    if (!existing) { res.status(404).send('<h2>Invalid unsubscribe link.</h2>'); return; }
    res.set('Content-Type', 'text/html');
    res.send(`<!DOCTYPE html><html><head><title>Unsubscribed</title><style>body{font-family:sans-serif;max-width:480px;margin:80px auto;text-align:center;color:#333}</style></head><body><h2>✅ You have been unsubscribed</h2><p>The email address <strong>${existing.email}</strong> has been removed from our mailing list.</p><p style="color:#999;font-size:13px">This may take up to 24 hours to take effect.</p></body></html>`);
  } catch {
    res.status(500).send('<h2>Something went wrong. Please try again.</h2>');
  }
});

// Confirm unsubscribe (POST — actually records it)
router.post('/unsubscribe/:token', async (req: Request, res: Response) => {
  const { token } = req.params;
  try {
    const record = await prisma.emailUnsubscribe.findUnique({ where: { token: token! } });
    if (!record) { res.status(404).json({ error: 'Invalid token' }); return; }
    res.json({ success: true, email: record.email });
  } catch {
    res.status(500).json({ error: 'Failed' });
  }
});

// SendGrid event webhook — no auth, receives bounce/spam/unsubscribe events
router.post('/sendgrid-webhook', async (req: Request, res: Response) => {
  const events: any[] = Array.isArray(req.body) ? req.body : [];
  res.status(200).send(); // Acknowledge immediately

  for (const event of events) {
    try {
      const { event: type, email, timestamp } = event as { event: string; email: string; timestamp: number };
      if (!type || !email) continue;

      const statusMap: Record<string, string> = {
        delivered:   'delivered',
        bounce:      'bounced',
        blocked:     'bounced',
        spamreport:  'spam',
        unsubscribe: 'unsubscribed',
        deferred:    'deferred',
      };

      const newStatus = statusMap[type];
      if (!newStatus) continue;

      // Update the most recent EmailLog for this email address
      const log = await prisma.emailLog.findFirst({
        where: { toEmail: email },
        orderBy: { createdAt: 'desc' },
      });

      if (log) {
        await prisma.emailLog.update({ where: { id: log.id }, data: { status: newStatus } });
      }

      // For unsubscribe events, also ensure the unsubscribe record exists
      if (type === 'unsubscribe' && log) {
        await prisma.emailUnsubscribe.upsert({
          where: { tenantId_email: { tenantId: log.tenantId, email } },
          create: { tenantId: log.tenantId, email },
          update: {},
        });
      }
    } catch (err) {
      logger.error('SendGrid webhook event error', err);
    }
  }
});

export default router;
