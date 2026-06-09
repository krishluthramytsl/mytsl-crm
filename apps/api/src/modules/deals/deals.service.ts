import { DealStage as PrismaDealStage } from '@bd-crm/database';
import { prisma } from '@bd-crm/database';
import { notifyDealWon, notifyStageChange } from '../integrations/slack.service';
import { invalidateDashboardCache } from '../dashboard/dashboard.service';

const userSelect = { id: true, name: true, email: true };

export async function listDeals(tenantId: string, filters: { stage?: string; leadId?: string; assignedTo?: string }) {
  const where = {
    tenantId,
    ...(filters.stage ? { stage: filters.stage as PrismaDealStage } : {}),
    ...(filters.leadId ? { leadId: filters.leadId } : {}),
    ...(filters.assignedTo ? { assignedTo: filters.assignedTo } : {}),
  };

  return prisma.deal.findMany({
    where,
    orderBy: { updatedAt: 'desc' },
    include: { lead: { select: { id: true, firstName: true, lastName: true, company: true, email: true } }, assignedUser: { select: userSelect } },
  });
}

export async function getDealById(id: string, tenantId: string) {
  return prisma.deal.findFirst({
    where: { id, tenantId },
    include: { lead: { select: { id: true, firstName: true, lastName: true, company: true, email: true } }, assignedUser: { select: userSelect } },
  });
}

export async function createDeal(tenantId: string, data: { leadId: string; title: string; value?: number; currency?: string; stage?: string; probability?: number; expectedCloseDate?: string; assignedTo?: string }) {
  const lead = await prisma.lead.findFirst({ where: { id: data.leadId, tenantId, isDeleted: false } });
  if (!lead) throw new Error('Lead not found');

  return prisma.deal.create({
    data: {
      tenantId,
      leadId: data.leadId,
      title: data.title,
      value: data.value ?? 0,
      currency: data.currency ?? 'USD',
      stage: (data.stage ?? 'discovery') as PrismaDealStage,
      probability: data.probability ?? 0,
      expectedCloseDate: data.expectedCloseDate ? new Date(data.expectedCloseDate) : undefined,
      assignedTo: data.assignedTo,
    },
  });
}

export async function updateDeal(id: string, tenantId: string, data: Partial<{ title: string; value: number; currency: string; probability: number; expectedCloseDate: string; assignedTo: string }>) {
  const existing = await prisma.deal.findFirst({ where: { id, tenantId } });
  if (!existing) return null;
  return prisma.deal.update({ where: { id }, data: { ...data, expectedCloseDate: data.expectedCloseDate ? new Date(data.expectedCloseDate) : undefined } });
}

export async function moveDealStage(id: string, tenantId: string, stage: string) {
  const existing = await prisma.deal.findFirst({
    where: { id, tenantId },
    include: { lead: { select: { firstName: true, lastName: true } } },
  });
  if (!existing) return null;
  const updated = await prisma.deal.update({ where: { id }, data: { stage: stage as PrismaDealStage } });
  const leadName = `${existing.lead.firstName} ${existing.lead.lastName}`;
  if (stage === 'closed_won') {
    notifyDealWon(tenantId, existing.title, Number(existing.value), existing.currency, leadName).catch(() => {});
  } else {
    notifyStageChange(tenantId, existing.title, stage, leadName).catch(() => {});
  }
  invalidateDashboardCache(tenantId).catch(() => {});
  return updated;
}

export async function deleteDeal(id: string, tenantId: string) {
  const existing = await prisma.deal.findFirst({ where: { id, tenantId } });
  if (!existing) return null;
  return prisma.deal.delete({ where: { id } });
}

export async function getPipelineByStage(tenantId: string) {
  return prisma.deal.groupBy({
    by: ['stage'],
    where: { tenantId },
    _count: true,
    _sum: { value: true },
  });
}
