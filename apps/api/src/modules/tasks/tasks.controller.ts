import { Request, Response } from 'express';
import { z } from 'zod';
import { TaskPriority } from '@bd-crm/shared';
import { prisma } from '@bd-crm/database';
import * as tasksService from './tasks.service';

const createSchema = z.object({
  leadId:      z.string().min(1).optional(),
  title:       z.string().min(1),
  description: z.string().optional(),
  dueDate:     z.string().optional(),
  priority:    z.nativeEnum(TaskPriority).optional(),
  assignedTo:  z.string().optional(),
});

const filtersSchema = z.object({
  filter:         z.enum(['overdue', 'today', 'upcoming', 'completed', 'all']).optional(),
  leadId:         z.string().optional(),
  assignedUserId: z.string().optional(),
  priority:       z.string().optional(),
  dateFrom:       z.string().optional(),
  dateTo:         z.string().optional(),
  page:           z.coerce.number().int().positive().default(1),
  limit:          z.coerce.number().int().positive().max(200).default(25),
});

export async function getById(req: Request, res: Response): Promise<void> {
  const task = await prisma.task.findFirst({
    where: { id: req.params['id'] as string, tenantId: req.user!.tenantId },
    include: {
      lead: { select: { id: true, firstName: true, lastName: true, company: true, email: true, status: true } },
      user: { select: { id: true, name: true, email: true } },
    },
  });
  if (!task) { res.status(404).json({ error: 'Task not found' }); return; }
  res.json(task);
}

export async function list(req: Request, res: Response): Promise<void> {
  const parse = filtersSchema.safeParse(req.query);
  if (!parse.success) { res.status(422).json({ error: 'Invalid query parameters' }); return; }
  const result = await tasksService.listTasks(req.user!.tenantId, req.user!.userId, req.user!.role, parse.data);
  res.json(result);
}

export async function stats(req: Request, res: Response): Promise<void> {
  const result = await tasksService.getTaskStats(req.user!.tenantId, req.user!.userId, req.user!.role);
  res.json(result);
}

export async function create(req: Request, res: Response): Promise<void> {
  const parse = createSchema.safeParse(req.body);
  if (!parse.success) {
    const first = parse.error.errors[0];
    res.status(422).json({ error: first?.message ?? 'Validation failed', field: first?.path.join('.') });
    return;
  }
  try {
    const task = await tasksService.createTask(req.user!.tenantId, req.user!.userId, parse.data);
    res.status(201).json(task);
  } catch (err: any) { res.status(400).json({ error: err.message }); }
}

export async function update(req: Request, res: Response): Promise<void> {
  const task = await tasksService.updateTask(req.params['id'] as string, req.user!.tenantId, req.body);
  if (!task) { res.status(404).json({ error: 'Task not found' }); return; }
  res.json(task);
}

export async function complete(req: Request, res: Response): Promise<void> {
  const task = await tasksService.completeTask(req.params['id'] as string, req.user!.tenantId, req.user!.userId);
  if (!task) { res.status(404).json({ error: 'Task not found' }); return; }
  res.json(task);
}

export async function remove(req: Request, res: Response): Promise<void> {
  const id = req.params['id'] as string;
  const existing = await prisma.task.findFirst({ where: { id, tenantId: req.user!.tenantId } });
  if (!existing) { res.status(404).json({ error: 'Task not found' }); return; }
  await prisma.task.delete({ where: { id } });
  res.json({ success: true });
}
