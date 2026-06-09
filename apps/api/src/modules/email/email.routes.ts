import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import { sendBulk, getEmailHistory, getEmailStats, getBestSendTime } from './bulkEmail.service';

const router = Router();
router.use(authenticate);

router.post('/send-bulk', async (req: Request, res: Response) => {
  const { leadIds, templateId, subject, body } = req.body as {
    leadIds?: string[]; templateId?: string; subject?: string; body?: string;
  };
  if (!Array.isArray(leadIds) || leadIds.length === 0) {
    res.status(422).json({ error: 'leadIds array is required' }); return;
  }
  if (!subject) { res.status(422).json({ error: 'subject is required' }); return; }
  if (!body && !templateId) { res.status(422).json({ error: 'body or templateId is required' }); return; }

  try {
    const result = await sendBulk(req.user!.tenantId, req.user!.userId, leadIds, {
      templateId,
      subject,
      body: body ?? '',
    });
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/history', async (req: Request, res: Response) => {
  const page = parseInt(String(req.query['page'] ?? '1'), 10);
  const leadId = req.query['leadId'] as string | undefined;
  res.json(await getEmailHistory(req.user!.tenantId, page, leadId));
});

router.get('/stats', async (req: Request, res: Response) => {
  res.json(await getEmailStats(req.user!.tenantId));
});

// Best send time — tenant-wide or per lead
router.get('/best-time', async (req: Request, res: Response) => {
  const leadId = req.query['leadId'] as string | undefined;
  res.json(await getBestSendTime(req.user!.tenantId, leadId));
});

export default router;
