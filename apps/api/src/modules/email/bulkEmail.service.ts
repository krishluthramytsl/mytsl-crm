import { prisma } from '@bd-crm/database';
import { redis } from '../../lib/redis';
import { emailQueue } from '../../workers/queues';
import { logger } from '../../lib/logger';

const DAILY_LIMIT = 100;

function dailyKey(tenantId: string) {
  const date = new Date().toISOString().slice(0, 10);
  return `email:daily:${tenantId}:${date}`;
}

export async function getDailyCount(tenantId: string): Promise<number> {
  const val = await redis.get(dailyKey(tenantId));
  return val ? parseInt(val, 10) : 0;
}

export async function incrementDailyCount(tenantId: string, by = 1): Promise<void> {
  const key = dailyKey(tenantId);
  await redis.incrby(key, by);
  await redis.expire(key, 86400);
}

export async function sendBulk(
  tenantId: string,
  userId: string,
  leadIds: string[],
  opts: { templateId?: string; subject: string; body: string }
) {
  const dailyCount = await getDailyCount(tenantId);
  const remaining = DAILY_LIMIT - dailyCount;

  if (remaining <= 0) {
    throw new Error(`Daily email limit of ${DAILY_LIMIT} reached. Resets at midnight.`);
  }

  const toSend = leadIds.slice(0, remaining);
  const skipped = leadIds.length - toSend.length;

  const leads = await prisma.lead.findMany({
    where: { id: { in: toSend }, tenantId, isDeleted: false, email: { not: null } },
    select: { id: true, firstName: true, lastName: true, email: true, company: true, title: true, industry: true },
  });

  if (leads.length === 0) throw new Error('No leads with email addresses found');

  const logs = await prisma.$transaction(
    leads.map((lead) =>
      prisma.emailLog.create({
        data: {
          tenantId,
          leadId: lead.id,
          userId,
          templateId: opts.templateId,
          subject: personalise(opts.subject, lead),
          toEmail: lead.email!,
          status: 'queued',
        },
      })
    )
  );

  for (const log of logs) {
    await emailQueue.add('send-email', { logId: log.id }, { attempts: 3, backoff: { type: 'exponential', delay: 5000 } });
  }

  await incrementDailyCount(tenantId, leads.length);

  return { queued: leads.length, skipped: skipped + (toSend.length - leads.length), dailyRemaining: remaining - leads.length };
}

export function personalise(text: string, lead: { firstName: string; lastName: string; company?: string | null; title?: string | null; industry?: string | null }) {
  return text
    .replace(/\{\{firstName\}\}/g, lead.firstName)
    .replace(/\{\{lastName\}\}/g, lead.lastName)
    .replace(/\{\{company\}\}/g, lead.company ?? '')
    .replace(/\{\{title\}\}/g, lead.title ?? '')
    .replace(/\{\{industry\}\}/g, lead.industry ?? '');
}

export async function getEmailHistory(tenantId: string, page = 1, leadId?: string, limit = 25) {
  const skip = (page - 1) * limit;
  const where = leadId ? { tenantId, leadId } : { tenantId };
  const [data, total] = await prisma.$transaction([
    prisma.emailLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: { lead: { select: { id: true, firstName: true, lastName: true, company: true } } },
    }),
    prisma.emailLog.count({ where }),
  ]);
  return { data, total, page, totalPages: Math.ceil(total / limit) };
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export async function getBestSendTime(tenantId: string, leadId?: string) {
  const where = leadId
    ? { tenantId, leadId, openedAt: { not: null } }
    : { tenantId, openedAt: { not: null } };

  const logs = await prisma.emailLog.findMany({ where, select: { openedAt: true } });

  if (logs.length < 3) {
    return { bestHour: 9, bestDay: 'Tuesday', confidence: 0, sampleSize: logs.length, message: 'Not enough data yet — sending at 9am Tuesday is a good default.' };
  }

  const hourCounts: Record<number, number> = {};
  const dayCounts: Record<number, number> = {};

  for (const log of logs) {
    const d = new Date(log.openedAt!);
    const h = d.getHours();
    const day = d.getDay();
    hourCounts[h] = (hourCounts[h] ?? 0) + 1;
    dayCounts[day] = (dayCounts[day] ?? 0) + 1;
  }

  const bestHour = parseInt(Object.entries(hourCounts).sort((a, b) => b[1] - a[1])[0]![0], 10);
  const bestDayNum = parseInt(Object.entries(dayCounts).sort((a, b) => b[1] - a[1])[0]![0], 10);
  const confidence = Math.round((Math.max(...Object.values(hourCounts)) / logs.length) * 100);

  const label = bestHour < 12 ? `${bestHour}:00 AM` : bestHour === 12 ? '12:00 PM' : `${bestHour - 12}:00 PM`;

  return {
    bestHour,
    bestDay: DAYS[bestDayNum]!,
    bestDayNum,
    bestHourLabel: label,
    confidence,
    sampleSize: logs.length,
    message: `Best time to send: ${DAYS[bestDayNum]} at ${label} (${confidence}% of opens, ${logs.length} data points)`,
  };
}

export async function getEmailStats(tenantId: string) {
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [sent, opened, clicked, sentToday, dailyLimit] = await Promise.all([
    prisma.emailLog.count({ where: { tenantId, status: 'sent' } }),
    prisma.emailLog.count({ where: { tenantId, openedAt: { not: null } } }),
    prisma.emailLog.count({ where: { tenantId, clickedAt: { not: null } } }),
    prisma.emailLog.count({ where: { tenantId, createdAt: { gte: todayStart } } }),
    getDailyCount(tenantId),
  ]);

  return { sent, opened, clicked, sentToday, dailyLimit: DAILY_LIMIT, remaining: Math.max(0, DAILY_LIMIT - dailyLimit) };
}
