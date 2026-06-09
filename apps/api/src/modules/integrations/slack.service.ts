import axios from 'axios';
import { prisma } from '@bd-crm/database';
import { logger } from '../../lib/logger';

async function getSlackWebhook(tenantId: string): Promise<string | null> {
  const config = await prisma.icpConfig.findUnique({ where: { tenantId } });
  return (config as any)?.slackWebhookUrl ?? process.env['SLACK_WEBHOOK_URL'] ?? null;
}

async function send(webhookUrl: string, text: string, blocks?: object[]): Promise<void> {
  await axios.post(webhookUrl, { text, blocks });
}

export async function notifyEmailOpened(tenantId: string, leadName: string, company: string, subject: string): Promise<void> {
  const url = await getSlackWebhook(tenantId);
  if (!url) return;
  try {
    await send(url, `🔥 *Hot lead alert!* ${leadName}${company ? ` (${company})` : ''} opened your email: _${subject}_`);
  } catch (err) {
    logger.error('Slack notify failed', err);
  }
}

export async function notifyDealWon(tenantId: string, dealTitle: string, value: number, currency: string, leadName: string): Promise<void> {
  const url = await getSlackWebhook(tenantId);
  if (!url) return;
  try {
    const formatted = new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: 0 }).format(value);
    await send(url, `🎉 *Deal closed!* "${dealTitle}" — ${formatted} — ${leadName}`);
  } catch (err) {
    logger.error('Slack notify failed', err);
  }
}

export async function notifyStageChange(tenantId: string, dealTitle: string, newStage: string, leadName: string): Promise<void> {
  const url = await getSlackWebhook(tenantId);
  if (!url) return;
  try {
    await send(url, `📊 Deal "${dealTitle}" moved to *${newStage.replace('_', ' ')}* — ${leadName}`);
  } catch (err) {
    logger.error('Slack notify failed', err);
  }
}
