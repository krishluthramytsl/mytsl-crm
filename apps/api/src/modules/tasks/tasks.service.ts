import { TaskPriority as PrismaTaskPriority } from '@bd-crm/database';
import { TaskPriority, PAGINATION } from '@bd-crm/shared';
import { prisma } from '@bd-crm/database';
import { taskReminderQueue } from '../../workers/queues';

export async function createTask(tenantId: string, userId: string, data: { leadId: string; title: string; description?: string; dueDate?: string; priority?: TaskPriority; assignedTo?: string }) {
  const lead = await prisma.lead.findFirst({ where: { id: data.leadId, tenantId, isDeleted: false } });
  if (!lead) throw new Error('Lead not found');

  const task = await prisma.task.create({
    data: { tenantId, userId: data.assignedTo ?? userId, leadId: data.leadId, title: data.title, description: data.description, dueDate: data.dueDate ? new Date(data.dueDate) : undefined, priority: (data.priority ?? 'medium') as PrismaTaskPriority },
    include: { lead: { select: { firstName: true, lastName: true, company: true } } },
  });

  if (task.dueDate) {
    const now = Date.now();
    const dueMs = task.dueDate.getTime();
    const delay24h = dueMs - 24 * 60 * 60 * 1000 - now;
    const delay1h = dueMs - 60 * 60 * 1000 - now;
    if (delay24h > 0) await taskReminderQueue.add('reminder-24h', { taskId: task.id }, { delay: delay24h });
    if (delay1h > 0) await taskReminderQueue.add('reminder-1h', { taskId: task.id }, { delay: delay1h });
  }

  await prisma.activity.create({ data: { tenantId, leadId: data.leadId, userId, type: 'task_created', subject: `Task created: ${task.title}` } });
  return task;
}

export async function listTasks(tenantId: string, userId: string, role: string, filters: { filter?: string; leadId?: string; page?: number; limit?: number }) {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(filters.limit ?? PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const skip = (page - 1) * limit;
  const now = new Date();

  const baseWhere = { tenantId, ...(role === 'sales_rep' ? { userId } : {}), ...(filters.leadId ? { leadId: filters.leadId } : {}) };

  const filterWhere = (() => {
    switch (filters.filter) {
      case 'overdue': return { isCompleted: false, dueDate: { lt: now } };
      case 'today': { const s = new Date(now); s.setHours(0,0,0,0); const e = new Date(now); e.setHours(23,59,59,999); return { isCompleted: false, dueDate: { gte: s, lte: e } }; }
      case 'upcoming': return { isCompleted: false, dueDate: { gte: now, lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) } };
      case 'completed': return { isCompleted: true };
      default: return {};
    }
  })();

  const where = { ...baseWhere, ...filterWhere };

  const [data, total] = await prisma.$transaction([
    prisma.task.findMany({ where, skip, take: limit, orderBy: [{ isCompleted: 'asc' }, { dueDate: 'asc' }, { priority: 'desc' }], include: { lead: { select: { id: true, firstName: true, lastName: true, company: true } }, user: { select: { id: true, name: true, email: true } } } }),
    prisma.task.count({ where }),
  ]);

  return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function updateTask(id: string, tenantId: string, data: Partial<{ title: string; description: string; dueDate: string; priority: TaskPriority; assignedTo: string }>) {
  const existing = await prisma.task.findFirst({ where: { id, tenantId } });
  if (!existing) return null;
  return prisma.task.update({ where: { id }, data: { ...data, dueDate: data.dueDate ? new Date(data.dueDate) : undefined, priority: data.priority as PrismaTaskPriority | undefined, userId: data.assignedTo ?? undefined } });
}

export async function completeTask(id: string, tenantId: string, userId: string) {
  const task = await prisma.task.findFirst({ where: { id, tenantId } });
  if (!task) return null;
  const [updated] = await prisma.$transaction([
    prisma.task.update({ where: { id }, data: { isCompleted: true, completedAt: new Date() } }),
    prisma.activity.create({ data: { tenantId, leadId: task.leadId, userId, type: 'task_completed', subject: `Task completed: ${task.title}` } }),
  ]);
  return updated;
}

export async function getOverdueTasks(tenantId: string) {
  return prisma.task.findMany({
    where: { tenantId, isCompleted: false, dueDate: { lt: new Date() } },
    include: { user: { select: { id: true, name: true, email: true } }, lead: { select: { firstName: true, lastName: true, company: true } } },
  });
}
