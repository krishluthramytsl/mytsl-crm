import crypto from 'crypto';
import axios from 'axios';
import { prisma } from '@bd-crm/database';
import { logger } from '../../lib/logger';

export type WebhookEvent =
  | 'lead.created' | 'lead.updated' | 'lead.deleted'
  | 'deal.created' | 'deal.stage_changed' | 'deal.won'
  | 'task.created' | 'task.completed'
  | 'email.opened' | 'email.clicked';

export interface WebhookConfig {
  url: string;
  secret?: string;
  events: WebhookEvent[];
}

function sign(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

export async function getWebhookConfig(tenantId: string): Promise<WebhookConfig | null> {
  const config = await prisma.icpConfig.findUnique({ where: { tenantId } });
  if (!config) return null;
  const raw = (config as any).webhookConfig;
  if (!raw) return null;
  return typeof raw === 'string' ? JSON.parse(raw) : raw;
}

export async function setWebhookConfig(tenantId: string, config: WebhookConfig): Promise<void> {
  await prisma.icpConfig.upsert({
    where: { tenantId },
    update: { webhookConfig: config as any },
    create: { tenantId, webhookConfig: config as any },
  });
}

export async function fireWebhook(tenantId: string, event: WebhookEvent, data: object): Promise<void> {
  const config = await getWebhookConfig(tenantId);
  if (!config?.url) return;
  if (!config.events.includes(event)) return;

  const payload = JSON.stringify({ event, data, timestamp: new Date().toISOString(), tenantId });
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (config.secret) headers['X-BD-Signature'] = sign(payload, config.secret);

  try {
    await axios.post(config.url, payload, { headers, timeout: 10000 });
    logger.info(`Webhook fired: ${event} → ${config.url}`);
  } catch (err: any) {
    logger.error(`Webhook failed: ${event} → ${config.url}`, err.message);
  }
}
