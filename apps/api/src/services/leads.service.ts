import { Prisma, LeadStatus as PrismaLeadStatus } from '@prisma/client';
import { LeadFilters, CreateLeadRequest, UpdateLeadRequest, PAGINATION } from '@bd-crm/shared';
import { prisma } from '../utils/prisma';

function buildWhere(tenantId: string, filters: LeadFilters): Prisma.LeadWhereInput {
  const where: Prisma.LeadWhereInput = {
    tenantId,
    isDeleted: false,
  };

  if (filters.status) {
    where.status = Array.isArray(filters.status)
      ? { in: filters.status as PrismaLeadStatus[] }
      : (filters.status as PrismaLeadStatus);
  }

  if (filters.source) {
    where.source = Array.isArray(filters.source) ? { in: filters.source as any[] } : (filters.source as any);
  }

  if (filters.industry) where.industry = { contains: filters.industry, mode: 'insensitive' };

  if (filters.scoreMin !== undefined || filters.scoreMax !== undefined) {
    where.score = {
      ...(filters.scoreMin !== undefined ? { gte: filters.scoreMin } : {}),
      ...(filters.scoreMax !== undefined ? { lte: filters.scoreMax } : {}),
    };
  }

  if (filters.assignedTo) where.assignedTo = filters.assignedTo;

  if (filters.tags && filters.tags.length > 0) {
    where.tags = { hasEvery: filters.tags };
  }

  if (filters.search) {
    const search = filters.search;
    where.OR = [
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { company: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (filters.dateFrom || filters.dateTo) {
    where.createdAt = {
      ...(filters.dateFrom ? { gte: new Date(filters.dateFrom) } : {}),
      ...(filters.dateTo ? { lte: new Date(filters.dateTo) } : {}),
    };
  }

  return where;
}

export async function listLeads(tenantId: string, filters: LeadFilters, userId: string, role: string) {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(filters.limit ?? PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const skip = (page - 1) * limit;

  const effectiveFilters = { ...filters };
  if (role === 'sales_rep') {
    effectiveFilters.assignedTo = userId;
  }

  const where = buildWhere(tenantId, effectiveFilters);

  const orderBy: Prisma.LeadOrderByWithRelationInput = (() => {
    switch (filters.sortBy) {
      case 'score': return { score: filters.sortOrder ?? 'desc' };
      case 'createdAt': return { createdAt: filters.sortOrder ?? 'desc' };
      case 'updatedAt': return { updatedAt: filters.sortOrder ?? 'desc' };
      default: return { createdAt: 'desc' };
    }
  })();

  const [data, total] = await prisma.$transaction([
    prisma.lead.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        assignedUser: { select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true, createdAt: true, updatedAt: true } },
      },
    }),
    prisma.lead.count({ where }),
  ]);

  return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function getLeadById(id: string, tenantId: string) {
  return prisma.lead.findFirst({
    where: { id, tenantId, isDeleted: false },
    include: {
      assignedUser: { select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true, createdAt: true, updatedAt: true } },
      contacts: true,
      activities: {
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { user: { select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true, createdAt: true, updatedAt: true } } },
      },
      tasks: {
        where: { isCompleted: false },
        orderBy: { dueDate: 'asc' },
      },
      deals: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });
}

export async function createLead(data: CreateLeadRequest, tenantId: string) {
  if (!data.email && !data.phone) {
    throw new Error('At least one of email or phone is required');
  }
  return prisma.lead.create({
    data: {
      ...data,
      tenantId,
      tags: data.tags ?? [],
    },
  });
}

export async function updateLead(id: string, tenantId: string, data: UpdateLeadRequest) {
  const existing = await prisma.lead.findFirst({ where: { id, tenantId, isDeleted: false } });
  if (!existing) return null;

  return prisma.lead.update({ where: { id }, data });
}

export async function softDeleteLead(id: string, tenantId: string) {
  const existing = await prisma.lead.findFirst({ where: { id, tenantId, isDeleted: false } });
  if (!existing) return null;

  return prisma.lead.update({
    where: { id },
    data: { isDeleted: true, deletedAt: new Date() },
  });
}

export async function assignLead(id: string, tenantId: string, assignedTo: string) {
  const existing = await prisma.lead.findFirst({ where: { id, tenantId, isDeleted: false } });
  if (!existing) return null;

  const user = await prisma.user.findFirst({ where: { id: assignedTo, tenantId, isActive: true } });
  if (!user) throw new Error('User not found in this tenant');

  return prisma.lead.update({ where: { id }, data: { assignedTo } });
}

export async function updateLeadStage(id: string, tenantId: string, status: string, userId: string) {
  const existing = await prisma.lead.findFirst({ where: { id, tenantId, isDeleted: false } });
  if (!existing) return null;

  const [updated] = await prisma.$transaction([
    prisma.lead.update({ where: { id }, data: { status: status as PrismaLeadStatus } }),
    prisma.activity.create({
      data: {
        tenantId,
        leadId: id,
        userId,
        type: 'stage_change',
        subject: `Stage changed: ${existing.status} → ${status}`,
      },
    }),
  ]);

  return updated;
}

export async function getLeadStats(tenantId: string) {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  const [byStatus, bySource, total, addedThisWeek, addedLastWeek, hot, warm, cold] =
    await prisma.$transaction([
      prisma.lead.groupBy({ by: ['status'], where: { tenantId, isDeleted: false }, _count: true }),
      prisma.lead.groupBy({ by: ['source'], where: { tenantId, isDeleted: false }, _count: true }),
      prisma.lead.count({ where: { tenantId, isDeleted: false } }),
      prisma.lead.count({ where: { tenantId, isDeleted: false, createdAt: { gte: weekAgo } } }),
      prisma.lead.count({ where: { tenantId, isDeleted: false, createdAt: { gte: twoWeeksAgo, lt: weekAgo } } }),
      prisma.lead.count({ where: { tenantId, isDeleted: false, score: { gte: 70 } } }),
      prisma.lead.count({ where: { tenantId, isDeleted: false, score: { gte: 40, lt: 70 } } }),
      prisma.lead.count({ where: { tenantId, isDeleted: false, score: { lt: 40 } } }),
    ]);

  return {
    totalLeads: total,
    byStatus: Object.fromEntries(byStatus.map((r) => [r.status, r._count])),
    bySource: Object.fromEntries(bySource.map((r) => [r.source, r._count])),
    byScoreRange: { hot, warm, cold },
    addedThisWeek,
    addedLastWeek,
  };
}

export async function bulkAssign(ids: string[], tenantId: string, assignedTo: string) {
  const user = await prisma.user.findFirst({ where: { id: assignedTo, tenantId, isActive: true } });
  if (!user) throw new Error('User not found');

  return prisma.lead.updateMany({
    where: { id: { in: ids }, tenantId, isDeleted: false },
    data: { assignedTo },
  });
}

export async function bulkUpdateStatus(ids: string[], tenantId: string, status: string) {
  return prisma.lead.updateMany({
    where: { id: { in: ids }, tenantId, isDeleted: false },
    data: { status: status as PrismaLeadStatus },
  });
}

export async function bulkAddTag(ids: string[], tenantId: string, tag: string) {
  const leads = await prisma.lead.findMany({
    where: { id: { in: ids }, tenantId, isDeleted: false },
    select: { id: true, tags: true },
  });

  await Promise.all(
    leads.map((lead) => {
      if (!lead.tags.includes(tag)) {
        return prisma.lead.update({
          where: { id: lead.id },
          data: { tags: { push: tag } },
        });
      }
      return Promise.resolve();
    })
  );
}

export async function bulkDelete(ids: string[], tenantId: string) {
  return prisma.lead.updateMany({
    where: { id: { in: ids }, tenantId, isDeleted: false },
    data: { isDeleted: true, deletedAt: new Date() },
  });
}
