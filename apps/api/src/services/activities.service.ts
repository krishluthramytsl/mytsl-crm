import { ActivityType as PrismaActivityType } from '@prisma/client';
import { ActivityType, PAGINATION } from '@bd-crm/shared';
import { prisma } from '../utils/prisma';

export async function createActivity(
  tenantId: string,
  userId: string,
  data: {
    leadId: string;
    type: ActivityType;
    subject: string;
    body?: string;
    outcome?: string;
    duration?: number;
  }
) {
  const lead = await prisma.lead.findFirst({
    where: { id: data.leadId, tenantId, isDeleted: false },
  });
  if (!lead) throw new Error('Lead not found');

  return prisma.activity.create({
    data: {
      tenantId,
      userId,
      leadId: data.leadId,
      type: data.type as PrismaActivityType,
      subject: data.subject,
      body: data.body,
      outcome: data.outcome,
      duration: data.duration,
    },
    include: {
      user: { select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true, createdAt: true, updatedAt: true } },
    },
  });
}

export async function getActivitiesForLead(
  leadId: string,
  tenantId: string,
  filters: { type?: string; page?: number; limit?: number }
) {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(filters.limit ?? PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const skip = (page - 1) * limit;

  const where = {
    leadId,
    tenantId,
    ...(filters.type ? { type: filters.type as PrismaActivityType } : {}),
  };

  const [data, total] = await prisma.$transaction([
    prisma.activity.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true, createdAt: true, updatedAt: true } },
      },
    }),
    prisma.activity.count({ where }),
  ]);

  return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function getRecentActivities(tenantId: string, userId: string, role: string, limit = 10) {
  const where = {
    tenantId,
    ...(role === 'sales_rep' ? { userId } : {}),
  };

  return prisma.activity.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: {
      user: { select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true, createdAt: true, updatedAt: true } },
      lead: { select: { id: true, firstName: true, lastName: true, company: true } },
    },
  });
}
