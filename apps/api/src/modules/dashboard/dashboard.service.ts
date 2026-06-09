import { prisma } from '@bd-crm/database';
import { redis } from '../../lib/redis';

const DASHBOARD_TTL = 300; // 5 minutes

export async function getDashboardMetrics(tenantId: string, userId: string, role: string) {
  const cacheKey = `dashboard:${tenantId}:${role === 'sales_rep' ? userId : 'all'}`;

  const cached = await redis.get(cacheKey).catch(() => null);
  if (cached) return JSON.parse(cached);

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now); todayEnd.setHours(23, 59, 59, 999);

  const activityWhere = role === 'sales_rep' ? { tenantId, userId } : { tenantId };

  const [totalLeads, totalLeadsLastMonth, leadsThisWeek, tasksDueToday, pipelineValue, leadsByStatus, topSources, pipelineByStage, recentActivities] =
    await prisma.$transaction([
      prisma.lead.count({ where: { tenantId, isDeleted: false } }),
      prisma.lead.count({ where: { tenantId, isDeleted: false, createdAt: { lt: weekAgo } } }),
      prisma.lead.count({ where: { tenantId, isDeleted: false, createdAt: { gte: weekAgo } } }),
      prisma.task.count({ where: { tenantId, isCompleted: false, dueDate: { gte: todayStart, lte: todayEnd }, ...(role === 'sales_rep' ? { userId } : {}) } }),
      prisma.deal.aggregate({ where: { tenantId, stage: { notIn: ['closed_won', 'closed_lost'] } }, _sum: { value: true } }),
      prisma.lead.groupBy({ by: ['status'], where: { tenantId, isDeleted: false }, _count: true }),
      prisma.lead.groupBy({ by: ['source'], where: { tenantId, isDeleted: false }, _count: true, orderBy: { _count: { source: 'desc' } }, take: 6 }),
      prisma.deal.groupBy({ by: ['stage'], where: { tenantId }, _count: true, _sum: { value: true } }),
      prisma.activity.findMany({ where: activityWhere, orderBy: { createdAt: 'desc' }, take: 10, include: { user: { select: { id: true, name: true, email: true } }, lead: { select: { id: true, firstName: true, lastName: true, company: true } } } }),
    ]);

  const leadsOverTimePrisma = await prisma.lead.findMany({
    where: { tenantId, isDeleted: false, createdAt: { gte: thirtyDaysAgo } },
    select: { createdAt: true },
    orderBy: { createdAt: 'asc' },
  });

  const dayMap = new Map<string, number>();
  for (let d = 0; d < 30; d++) {
    const day = new Date(thirtyDaysAgo.getTime() + d * 24 * 60 * 60 * 1000);
    dayMap.set(day.toISOString().slice(0, 10), 0);
  }
  for (const lead of leadsOverTimePrisma) {
    const key = lead.createdAt.toISOString().slice(0, 10);
    dayMap.set(key, (dayMap.get(key) ?? 0) + 1);
  }

  const result = {
    totalLeads,
    totalLeadsChange: totalLeads - totalLeadsLastMonth,
    pipelineValue: Number(pipelineValue._sum.value ?? 0),
    leadsAddedThisWeek: leadsThisWeek,
    tasksDueToday,
    leadsByStatus: leadsByStatus.map((r) => ({ status: r.status, count: r._count })),
    leadsOverTime: Array.from(dayMap.entries()).map(([date, count]) => ({ date, count })),
    pipelineByStage: pipelineByStage.map((r) => ({ stage: r.stage, count: r._count, value: Number(r._sum.value ?? 0) })),
    topSources: topSources.map((r) => ({ source: r.source, count: r._count })),
    recentActivities,
  };

  redis.setex(cacheKey, DASHBOARD_TTL, JSON.stringify(result)).catch(() => {});
  return result;
}

export async function invalidateDashboardCache(tenantId: string) {
  const keys = await redis.keys(`dashboard:${tenantId}:*`).catch(() => [] as string[]);
  if (keys.length > 0) redis.del(...keys).catch(() => {});
}
