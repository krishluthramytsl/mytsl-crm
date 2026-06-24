import { TaskPriority as PrismaTaskPriority } from '@bd-crm/database';
import { TaskPriority, PAGINATION } from '@bd-crm/shared';
import { prisma } from '@bd-crm/database';
import { taskReminderQueue } from '../../workers/queues';

export async function createTask(
  tenantId: string,
  userId: string,
  data: {
    leadId?: string;
    title: string;
    description?: string;
    dueDate?: string;
    priority?: TaskPriority;
    assignedTo?: string;
  }
) {
  if (data.leadId) {
    const lead = await prisma.lead.findFirst({ where: { id: data.leadId, tenantId, isDeleted: false } });
    if (!lead) throw new Error('Lead not found');
  }

  const task = await prisma.task.create({
    data: {
      tenantId,
      userId: data.assignedTo ?? userId,
      ...(data.leadId ? { leadId: data.leadId } : {}),
      title: data.title,
      description: data.description,
      dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
      priority: (data.priority ?? 'medium') as PrismaTaskPriority,
    },
    include: {
      lead: { select: { firstName: true, lastName: true, company: true } },
      user: { select: { id: true, name: true, email: true } },
    },
  });

  if (task.dueDate) {
    const now = Date.now();
    const dueMs = task.dueDate.getTime();
    const delay24h = dueMs - 24 * 60 * 60 * 1000 - now;
    const delay1h = dueMs - 60 * 60 * 1000 - now;
    if (delay24h > 0) await taskReminderQueue.add('reminder-24h', { taskId: task.id }, { delay: delay24h });
    if (delay1h > 0) await taskReminderQueue.add('reminder-1h', { taskId: task.id }, { delay: delay1h });
  }

  if (data.leadId) {
    await prisma.activity.create({
      data: { tenantId, leadId: data.leadId, userId, type: 'task_created', subject: `Task created: ${task.title}` },
    });
  }

  return task;
}

export async function listTasks(
  tenantId: string,
  userId: string,
  role: string,
  filters: {
    filter?: string;
    leadId?: string;
    assignedUserId?: string;
    priority?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    limit?: number;
  }
) {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(filters.limit ?? PAGINATION.DEFAULT_LIMIT, 200);
  const skip = (page - 1) * limit;
  const now = new Date();

  const scopeWhere = role === 'sales_rep' ? { userId } : {};
  const memberWhere = filters.assignedUserId ? { userId: filters.assignedUserId } : {};
  const priorityWhere = filters.priority && filters.priority !== 'all' ? { priority: filters.priority as PrismaTaskPriority } : {};

  const baseWhere = {
    tenantId,
    ...scopeWhere,
    ...memberWhere,
    ...(filters.leadId ? { leadId: filters.leadId } : {}),
    ...priorityWhere,
  };

  const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now); todayEnd.setHours(23, 59, 59, 999);

  const filterWhere = (() => {
    if (filters.dateFrom && filters.dateTo) {
      return { dueDate: { gte: new Date(filters.dateFrom), lte: new Date(filters.dateTo) } };
    }
    switch (filters.filter) {
      case 'overdue':   return { isCompleted: false, dueDate: { lt: todayStart } };
      case 'today':     return { isCompleted: false, dueDate: { gte: todayStart, lte: todayEnd } };
      case 'upcoming':  return { isCompleted: false, dueDate: { gt: todayEnd, lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) } };
      case 'completed': return { isCompleted: true };
      default:          return {};
    }
  })();

  const where = { ...baseWhere, ...filterWhere };

  const [data, total] = await prisma.$transaction([
    prisma.task.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ isCompleted: 'asc' }, { priority: 'desc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
      include: {
        lead: { select: { id: true, firstName: true, lastName: true, company: true } },
        user: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.task.count({ where }),
  ]);

  return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function getTaskStats(tenantId: string, userId: string, role: string) {
  const now = new Date();
  const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now); todayEnd.setHours(23, 59, 59, 999);
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const baseWhere = role === 'sales_rep' ? { tenantId, userId } : { tenantId };

  const [totalPending, dueToday, overdue, completedThisWeek] = await prisma.$transaction([
    prisma.task.count({ where: { ...baseWhere, isCompleted: false } }),
    prisma.task.count({ where: { ...baseWhere, isCompleted: false, dueDate: { gte: todayStart, lte: todayEnd } } }),
    prisma.task.count({ where: { ...baseWhere, isCompleted: false, dueDate: { lt: todayStart } } }),
    prisma.task.count({ where: { ...baseWhere, isCompleted: true, completedAt: { gte: weekAgo } } }),
  ]);

  type MemberStat = {
    id: string; name: string; email: string; role: string;
    pending: number; completedThisWeek: number; overdue: number;
    today: number; highPriority: number; total: number; completionRate: number;
  };

  let memberStats: MemberStat[] = [];

  if (role !== 'sales_rep') {
    const members = await prisma.user.findMany({
      where: { tenantId, isActive: true },
      select: { id: true, name: true, email: true, role: true },
      orderBy: { name: 'asc' },
    });

    memberStats = await Promise.all(
      members.map(async (member) => {
        const [pending, completed, overdueCount, todayCount, highPriority] = await prisma.$transaction([
          prisma.task.count({ where: { tenantId, userId: member.id, isCompleted: false } }),
          prisma.task.count({ where: { tenantId, userId: member.id, isCompleted: true, completedAt: { gte: weekAgo } } }),
          prisma.task.count({ where: { tenantId, userId: member.id, isCompleted: false, dueDate: { lt: todayStart } } }),
          prisma.task.count({ where: { tenantId, userId: member.id, isCompleted: false, dueDate: { gte: todayStart, lte: todayEnd } } }),
          prisma.task.count({ where: { tenantId, userId: member.id, isCompleted: false, priority: 'high' } }),
        ]);
        const total = pending + completed;
        return {
          ...member,
          pending,
          completedThisWeek: completed,
          overdue: overdueCount,
          today: todayCount,
          highPriority,
          total,
          completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
        };
      })
    );
  }

  return { totalPending, dueToday, overdue, completedThisWeek, memberStats };
}

export async function updateTask(
  id: string,
  tenantId: string,
  data: Partial<{ title: string; description: string; dueDate: string; priority: TaskPriority; assignedTo: string }>
) {
  const existing = await prisma.task.findFirst({ where: { id, tenantId } });
  if (!existing) return null;
  return prisma.task.update({
    where: { id },
    data: {
      title: data.title,
      description: data.description,
      dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
      priority: data.priority as PrismaTaskPriority | undefined,
      userId: data.assignedTo ?? undefined,
    },
    include: {
      lead: { select: { id: true, firstName: true, lastName: true, company: true } },
      user: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function completeTask(id: string, tenantId: string, userId: string) {
  const task = await prisma.task.findFirst({ where: { id, tenantId } });
  if (!task) return null;
  const updated = await prisma.task.update({ where: { id }, data: { isCompleted: true, completedAt: new Date() } });
  if (task.leadId) {
    await prisma.activity.create({
      data: { tenantId, leadId: task.leadId, userId, type: 'task_completed', subject: `Task completed: ${task.title}` },
    });
  }
  return updated;
}

export async function getOverdueTasks(tenantId: string) {
  return prisma.task.findMany({
    where: { tenantId, isCompleted: false, dueDate: { lt: new Date() } },
    include: {
      user: { select: { id: true, name: true, email: true } },
      lead: { select: { firstName: true, lastName: true, company: true } },
    },
  });
}
