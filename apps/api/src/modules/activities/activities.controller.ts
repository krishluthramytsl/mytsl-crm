import { Request, Response } from 'express';
import { z } from 'zod';
import { ActivityType } from '@bd-crm/shared';
import * as activitiesService from './activities.service';

const createSchema = z.object({
  leadId: z.string().min(1),
  type: z.nativeEnum(ActivityType),
  subject: z.string().min(1),
  body: z.string().optional(),
  outcome: z.string().optional(),
  duration: z.number().int().positive().optional(),
});

export async function create(req: Request, res: Response): Promise<void> {
  const parse = createSchema.safeParse(req.body);
  if (!parse.success) { const first = parse.error.errors[0]; res.status(422).json({ error: first?.message ?? 'Validation failed', field: first?.path.join('.') }); return; }

  try {
    const activity = await activitiesService.createActivity(req.user!.tenantId, req.user!.userId, parse.data);
    res.status(201).json(activity);
  } catch (err: any) { res.status(400).json({ error: err.message }); }
}

export async function listForLead(req: Request, res: Response): Promise<void> {
  const { leadId } = req.params as { leadId: string };
  const { type, page, limit } = req.query as { type?: string; page?: string; limit?: string };

  const result = await activitiesService.getActivitiesForLead(leadId, req.user!.tenantId, {
    type,
    page: page ? parseInt(page) : undefined,
    limit: limit ? parseInt(limit) : undefined,
  });
  res.json(result);
}

export async function listRecent(req: Request, res: Response): Promise<void> {
  const activities = await activitiesService.getRecentActivities(req.user!.tenantId, req.user!.userId, req.user!.role);
  res.json(activities);
}

export async function remove(req: Request, res: Response): Promise<void> {
  const activity = await activitiesService.deleteActivity(req.params['id']!, req.user!.tenantId);
  if (!activity) { res.status(404).json({ error: 'Activity not found' }); return; }
  res.json({ success: true });
}
