import { prisma } from '../utils/prisma';

export async function getDashboardMetrics(tenantId: string, userId: string, role: string) {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now); todayEnd.setHours(23, 59, 59, 999);

  const activityWhere = role === 'sales_rep' ? { tenantId, userId } : { tenantId };

  const [
    totalLeads,
    totalLeadsLastMonth,
    leadsThisWeek,
    tasksDueToday,
    pipelineValue,
    leadsByStatus,
    topSources,
    pipelineByStage,
    recentActivities,
  ] = await prisma.$transaction([
    prisma.lead.count({ where: { tenantId, isDeleted: false } }),
    prisma.lead.count({ where: { tenantId, isDeleted: false, createdAt: { lt: weekAgo } } }),
    prisma.lead.count({ where: { tenantId, isDeleted: false, createdAt: { gte: weekAgo } } }),
    prisma.task.count({
      where: {
        tenantId,
        isCompleted: false,
        dueDate: { gte: todayStart, lte: todayEnd },
        ...(role === 'sales_rep' ? { userId } : {}),
      },
    }),
    prisma.deal.aggregate({
      where: {
        tenantId,
        stage: { notIn: ['closed_won', 'closed_lost'] },
      },
      _sum: { value: true },
    }),
    prisma.lead.groupBy({
      by: ['status'],
      where: { tenantId, isDeleted: false },
      _count: true,
    }),
    prisma.lead.groupBy({
      by: ['source'],
      where: { tenantId, isDeleted: false },
      _count: true,
      orderBy: { _count: { source: 'desc' } },
      take: 6,
    }),
    prisma.deal.groupBy({
      by: ['stage'],
      where: { tenantId },
      _count: true,
      _sum: { value: true },
    }),
    prisma.activity.findMany({
      where: activityWhere,
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: {
        user: { select: { id: true, name: true, email: true } },
        lead: { select: { id: true, firstName: true, lastName: true, company: true } },
      },
    }),
  ]);

  // Build 30-day leads-over-time series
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
  const leadsOverTime = Array.from(dayMap.entries()).map(([date, count]) => ({ date, count }));

  const totalLeadsChange = totalLeads - totalLeadsLastMonth;

  return {
    totalLeads,
    totalLeadsChange,
    pipelineValue: Number(pipelineValue._sum.value ?? 0),
    leadsAddedThisWeek: leadsThisWeek,
    tasksDueToday,
    leadsByStatus: leadsByStatus.map((r) => ({ status: r.status, count: r._count })),
    leadsOverTime,
    pipelineByStage: pipelineByStage.map((r) => ({
      stage: r.stage,
      count: r._count,
      value: Number(r._sum.value ?? 0),
    })),
    topSources: topSources.map((r) => ({ source: r.source, count: r._count })),
    recentActivities,
  };
}
