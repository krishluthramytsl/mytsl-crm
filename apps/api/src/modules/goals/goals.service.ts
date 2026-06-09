import { prisma } from '@bd-crm/database';

export async function listGoals(tenantId: string, period?: string, userId?: string) {
  const where: any = { tenantId };
  if (period) where.period = period;
  if (userId) where.userId = userId;
  return prisma.goal.findMany({
    where,
    include: { user: { select: { id: true, name: true, email: true, role: true } } },
    orderBy: [{ period: 'desc' }, { type: 'asc' }],
  });
}

export async function upsertGoal(tenantId: string, data: {
  userId: string; type: string; targetValue: number; period: string;
}) {
  return prisma.goal.upsert({
    where: { tenantId_userId_type_period: { tenantId, userId: data.userId, type: data.type, period: data.period } },
    create: { tenantId, ...data },
    update: { targetValue: data.targetValue },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
}

export async function deleteGoal(id: string, tenantId: string) {
  const existing = await prisma.goal.findFirst({ where: { id, tenantId } });
  if (!existing) return false;
  await prisma.goal.delete({ where: { id } });
  return true;
}

// Compute actual value for a user+type+period from live data
export async function computeActual(tenantId: string, userId: string, type: string, period: string): Promise<number> {
  const [year, month] = period.split('-').map(Number);
  if (!year || !month) return 0;
  const start = new Date(year, month - 1, 1);
  const end   = new Date(year, month, 0, 23, 59, 59, 999);

  switch (type) {
    case 'revenue': {
      const deals = await prisma.deal.findMany({
        where: { tenantId, assignedTo: userId, stage: 'closed_won', updatedAt: { gte: start, lte: end } },
        select: { value: true },
      });
      return deals.reduce((s, d) => s + Number(d.value), 0);
    }
    case 'deals': {
      return prisma.deal.count({
        where: { tenantId, assignedTo: userId, stage: 'closed_won', updatedAt: { gte: start, lte: end } },
      });
    }
    case 'leads': {
      return prisma.lead.count({
        where: { tenantId, assignedTo: userId, isDeleted: false, createdAt: { gte: start, lte: end } },
      });
    }
    case 'calls': {
      return prisma.activity.count({
        where: { tenantId, userId, type: 'call_made', createdAt: { gte: start, lte: end } },
      });
    }
    case 'emails': {
      return prisma.activity.count({
        where: { tenantId, userId, type: 'email_sent', createdAt: { gte: start, lte: end } },
      });
    }
    case 'tasks': {
      return prisma.task.count({
        where: { tenantId, userId, isCompleted: true, updatedAt: { gte: start, lte: end } },
      });
    }
    default:
      return 0;
  }
}
