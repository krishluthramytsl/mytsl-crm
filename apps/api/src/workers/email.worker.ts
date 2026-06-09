import { Worker } from 'bullmq';
import nodemailer from 'nodemailer';
import { prisma } from '@bd-crm/database';
import { redis } from '../lib/redis';
import { logger } from '../lib/logger';
import { personalise } from '../modules/email/bulkEmail.service';

const FROM = process.env['EMAIL_FROM'] ?? 'noreply@bdcrm.local';
const API_URL = process.env['API_URL'] ?? 'http://localhost:4000';

function createTransport() {
  if (process.env['SENDGRID_API_KEY']) {
    return nodemailer.createTransport({
      host: 'smtp.sendgrid.net',
      port: 587,
      auth: { user: 'apikey', pass: process.env['SENDGRID_API_KEY'] },
    });
  }
  return nodemailer.createTransport({ jsonTransport: true });
}

const transport = createTransport();

function injectTracking(body: string, trackingId: string, unsubscribeToken?: string): string {
  const pixel = `<img src="${API_URL}/track/open/${trackingId}" width="1" height="1" style="display:none" />`;
  const tracked = body.replace(
    /<a\s+href="([^"]+)"/gi,
    (_, url) => `<a href="${API_URL}/track/click/${trackingId}?url=${encodeURIComponent(url)}"`
  );
  const unsubLink = unsubscribeToken
    ? `<div style="text-align:center;padding:16px 0;border-top:1px solid #eee;margin-top:24px"><a href="${API_URL}/track/unsubscribe/${unsubscribeToken}" style="color:#999;font-size:11px;text-decoration:underline">Unsubscribe</a></div>`
    : '';
  return `<div style="font-family:sans-serif;max-width:600px;margin:0 auto">${tracked.replace(/\n/g, '<br/>')}</div>${unsubLink}${pixel}`;
}

async function getOrCreateUnsubscribeToken(tenantId: string, email: string): Promise<string> {
  const existing = await prisma.emailUnsubscribe.findUnique({ where: { tenantId_email: { tenantId, email } } });
  if (existing) return existing.token;
  const created = await prisma.emailUnsubscribe.create({ data: { tenantId, email } });
  return created.token;
}

export const emailWorker = new Worker(
  'emails',
  async (job) => {
    const { logId } = job.data as { logId: string };

    const log = await prisma.emailLog.findUnique({
      where: { id: logId },
      include: {
        lead: { select: { firstName: true, lastName: true, company: true, title: true, industry: true } },
      },
    });

    if (!log) { logger.warn(`EmailLog ${logId} not found`); return; }

    const subject = personalise(log.subject, log.lead as any);
    let bodyText = log.subject;

    if (log.templateId) {
      const tpl = await prisma.emailTemplate.findUnique({ where: { id: log.templateId } });
      if (tpl) bodyText = personalise(tpl.body, log.lead as any);
    }

    // Skip if unsubscribed
    const unsub = await prisma.emailUnsubscribe.findUnique({ where: { tenantId_email: { tenantId: log.tenantId, email: log.toEmail } } });
    if (unsub) {
      await prisma.emailLog.update({ where: { id: logId }, data: { status: 'skipped', error: 'Recipient unsubscribed' } });
      logger.info(`Skipped email to unsubscribed ${log.toEmail}`);
      return;
    }

    const unsubToken = await getOrCreateUnsubscribeToken(log.tenantId, log.toEmail);
    const html = injectTracking(bodyText, log.trackingId, unsubToken);

    try {
      await transport.sendMail({ from: FROM, to: log.toEmail, subject, html });
      await prisma.emailLog.update({ where: { id: logId }, data: { status: 'sent', sentAt: new Date() } });
      logger.info(`Email sent to ${log.toEmail}`);
    } catch (err: any) {
      await prisma.emailLog.update({ where: { id: logId }, data: { status: 'failed', error: err.message } });
      throw err;
    }
  },
  { connection: redis, concurrency: 10 }
);

emailWorker.on('failed', (job, err) => {
  logger.error(`Email job ${job?.id} failed`, err);
});
