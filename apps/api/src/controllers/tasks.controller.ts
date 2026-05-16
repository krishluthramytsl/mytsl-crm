import { Request, Response } from 'express';
import { z } from 'zod';
import { TaskPriority } from '@bd-crm/shared';
import * as tasksService from '../services/tasks.service';

const createSchema = z.object({
  leadId: z.string(),
  title: z.string().min(1),
  description: z.string().optional(),
  dueDate: z.string().optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  assignedTo: z.string().optional(),
});

export async function create(req: Request, res: Response): Promise<void> {
  const parse = createSchema.safeParse(req.body);
  if (!parse.success) {
    const first = parse.error.errors[0];
    res.status(422).json({ error: first?.message, field: first?.path.join('.') });
    return;
  }

  try {
    const task = await tasksService.createTask(req.user!.tenantId, req.user!.userId, parse.data);
    res.status(201).json(task);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
}

export async function list(req: Request, res: Response): Promise<void> {
  const result = await tasksService.listTasks(req.user!.tenantId, req.user!.userId, req.user!.role, {
    filter: req.query['filter'] as string,
    leadId: req.query['leadId'] as string,
    page: req.query['page'] ? Number(req.query['page']) : undefined,
    limit: req.query['limit'] ? Number(req.query['limit']) : undefined,
  });
  res.json(result);
}

export async function complete(req: Request, res: Response): Promise<void> {
  const task = await tasksService.completeTask(req.params['id']!, req.user!.tenantId, req.user!.userId);
  if (!task) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }
  res.json(task);
}
