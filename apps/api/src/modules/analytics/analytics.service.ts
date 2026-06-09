import { prisma } from '@bd-crm/database';
import { redis } from '../../lib/redis';
import { logger } from '../../lib/logger';

const TTL = 300; // 5 minutes

async function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const hit = await redis.get(key).catch(() => null);
  if (hit) return JSON.parse(hit) as T;
  const result = await fn();
  redis.setex(key, TTL, JSON.stringify(result)).catch(() => {});
  return result;
}

// ─── Conversion funnel ────────────────────────────────────────────────────────

export async function getConversionFunnel(tenantId: string) {
  return cached(`analytics:funnel:${tenantId}`, async () => {
    const statusOrder = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'];

    const counts = await prisma.lead.groupBy({
      by: ['status'],
      where: { tenantId, isDeleted: false },
      _count: true,
    });

    const map = Object.fromEntries(counts.map((c) => [c.status, c._count]));
    const total = Object.values(map).reduce((s, n) => s + n, 0);

    return statusOrder.map((status, i) => {
      const count = map[status] ?? 0;
      const prev = i === 0 ? total : (map[statusOrder[i - 1]!] ?? 0);
      return {
        status,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
        conversionRate: prev > 0 ? Math.round((count / prev) * 100) : 0,
      };
    });
  });
}

// ─── Source performance ───────────────────────────────────────────────────────

export async function getSourcePerformance(tenantId: string) {
  return cached(`analytics:source-perf:${tenantId}`, async () => {
    const [leads, wonLeads] = await Promise.all([
      prisma.lead.groupBy({ by: ['source'], where: { tenantId, isDeleted: false }, _count: true }),
      prisma.lead.findMany({
        where: { tenantId, status: 'won', isDeleted: false },
        select: { source: true, deals: { select: { value: true } } },
      }),
    ]);

    const wonBySource: Record<string, { count: number; value: number }> = {};
    for (const lead of wonLeads) {
      const src = lead.source;
      if (!wonBySource[src]) wonBySource[src] = { count: 0, value: 0 };
      wonBySource[src]!.count++;
      wonBySource[src]!.value += lead.deals.reduce((s, d) => s + Number(d.value), 0);
    }

    return leads
      .sort((a, b) => b._count - a._count)
      .map((l) => ({
        source: l.source,
        totalLeads: l._count,
        wonLeads: wonBySource[l.source]?.count ?? 0,
        winRate: l._count > 0 ? Math.round(((wonBySource[l.source]?.count ?? 0) / l._count) * 100) : 0,
        revenue: wonBySource[l.source]?.value ?? 0,
      }));
  });
}

// ─── Team performance ─────────────────────────────────────────────────────────

export async function getTeamPerformance(tenantId: string) {
  return cached(`analytics:team-perf:${tenantId}`, async () => {
    const users = await prisma.user.findMany({
      where: { tenantId, isActive: true },
      select: { id: true, name: true, role: true },
    });

    const [allLeads, allActivities, allTasks, allDeals] = await prisma.$transaction([
      prisma.lead.groupBy({ by: ['assignedTo'], where: { tenantId, isDeleted: false }, _count: true }),
      prisma.activity.groupBy({ by: ['userId'], where: { tenantId }, _count: true }),
      prisma.task.groupBy({ by: ['userId'], where: { tenantId, isCompleted: true }, _count: true }),
      prisma.deal.groupBy({ by: ['assignedTo'], where: { tenantId, stage: 'closed_won' }, _count: true, _sum: { value: true } }),
    ]);

    const leadsMap   = Object.fromEntries(allLeads.map((r)      => [r.assignedTo,  r._count]));
    const actMap     = Object.fromEntries(allActivities.map((r) => [r.userId,       r._count]));
    const taskMap    = Object.fromEntries(allTasks.map((r)      => [r.userId,       r._count]));
    const dealMap    = Object.fromEntries(allDeals.map((r)      => [r.assignedTo,   { count: r._count, revenue: Number(r._sum.value ?? 0) }]));

    return users
      .map((user) => ({
        userId: user.id,
        name: user.name,
        role: user.role,
        leadsAssigned:    leadsMap[user.id]          ?? 0,
        activitiesLogged: actMap[user.id]            ?? 0,
        tasksCompleted:   taskMap[user.id]           ?? 0,
        dealsWon:         dealMap[user.id]?.count    ?? 0,
        revenue:          dealMap[user.id]?.revenue  ?? 0,
      }))
      .sort((a, b) => b.revenue - a.revenue);
  });
}

// ─── Activity breakdown ───────────────────────────────────────────────────────

export async function getActivityBreakdown(tenantId: string) {
  return cached(`analytics:activity:${tenantId}`, async () => {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [byType, activities] = await Promise.all([
      prisma.activity.groupBy({ by: ['type'], where: { tenantId, createdAt: { gte: thirtyDaysAgo } }, _count: true }),
      prisma.activity.findMany({ where: { tenantId, createdAt: { gte: thirtyDaysAgo } }, select: { createdAt: true } }),
    ]);

    const dayMap = new Map<string, number>();
    for (let d = 0; d < 30; d++) {
      const day = new Date(thirtyDaysAgo.getTime() + d * 24 * 60 * 60 * 1000);
      dayMap.set(day.toISOString().slice(0, 10), 0);
    }
    for (const a of activities) {
      const key = a.createdAt.toISOString().slice(0, 10);
      dayMap.set(key, (dayMap.get(key) ?? 0) + 1);
    }

    return {
      byType: byType.map((t) => ({ type: t.type, count: t._count })).sort((a, b) => b.count - a.count),
      overTime: Array.from(dayMap.entries()).map(([date, count]) => ({ date, count })),
    };
  });
}

// ─── Revenue by month ─────────────────────────────────────────────────────────

export async function getRevenueByMonth(tenantId: string) {
  return cached(`analytics:revenue:${tenantId}`, async () => {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const deals = await prisma.deal.findMany({
      where: { tenantId, stage: 'closed_won', updatedAt: { gte: sixMonthsAgo } },
      select: { value: true, updatedAt: true },
    });

    const monthMap = new Map<string, number>();
    for (let m = 0; m < 6; m++) {
      const d = new Date(sixMonthsAgo);
      d.setMonth(d.getMonth() + m);
      monthMap.set(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, 0);
    }

    for (const deal of deals) {
      const key = `${deal.updatedAt.getFullYear()}-${String(deal.updatedAt.getMonth() + 1).padStart(2, '0')}`;
      if (monthMap.has(key)) monthMap.set(key, (monthMap.get(key) ?? 0) + Number(deal.value));
    }

    return Array.from(monthMap.entries()).map(([month, revenue]) => ({ month, revenue }));
  });
}

// ─── AI Revenue Forecast (Feature 44) ────────────────────────────────────────

export async function getRevenueForecast(tenantId: string) {
  const geminiKey = process.env['GEMINI_API_KEY'];
  if (!geminiKey) return { forecast: null, message: 'GEMINI_API_KEY not configured' };

  const cacheKey = `analytics:forecast:${tenantId}`;
  const hit = await redis.get(cacheKey).catch(() => null);
  if (hit) return JSON.parse(hit);


  const [pipeline, historyRaw] = await Promise.all([
    prisma.deal.findMany({
      where: { tenantId, stage: { notIn: ['closed_won', 'closed_lost'] } },
      select: { value: true, stage: true, probability: true, expectedCloseDate: true },
    }),
    getRevenueByMonth(tenantId),
  ]);

  const pipelineSummary = pipeline.map((d) =>
    `${d.stage} — $${Number(d.value).toLocaleString()} — ${d.probability}% probability${d.expectedCloseDate ? ` — closes ${d.expectedCloseDate.toISOString().slice(0, 10)}` : ''}`
  ).join('\n');

  const historySummary = historyRaw.map((m) => `${m.month}: $${m.revenue.toLocaleString()}`).join(', ');

  try {
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    const model = new GoogleGenerativeAI(geminiKey).getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent(`
You are a sales analyst. Based on this CRM data, forecast this month's likely closed revenue.

Current pipeline:
${pipelineSummary || 'No active deals'}

Revenue history (last 6 months):
${historySummary || 'No history'}

Respond in JSON only: {"low": number, "likely": number, "high": number, "reasoning": "one sentence"}
`);
    const text = result.response.text().trim().replace(/^```json\n?/, '').replace(/\n?```$/, '');
    const out = { forecast: JSON.parse(text), generatedAt: new Date().toISOString() };
    redis.setex(cacheKey, 30 * 60, JSON.stringify(out)).catch(() => {}); // 30-min TTL for AI calls
    return out;
  } catch (err) {
    logger.error('Revenue forecast failed', err);
    return { forecast: null, message: 'Forecast generation failed' };
  }
}
