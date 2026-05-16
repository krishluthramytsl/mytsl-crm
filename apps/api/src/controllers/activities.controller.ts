import { Request, Response } from 'express';
import { z } from 'zod';
import { ActivityType } from '@bd-crm/shared';
import * as activitiesService from '../services/activities.service';

const createSchema = z.object({
  leadId: z.string(),
  type: z.nativeEnum(ActivityType),
  subject: z.string().min(1),
  body: z.string().optional(),
  outcome: z.string().optional(),
  duration: z.number().int().positive().optional(),
});

export async function create(req: Request, res: Response): Promise<void> {
  const parse = createSchema.safeParse(req.body);
  if (!parse.success) {
    const first = parse.error.errors[0];
    res.status(422).json({ error: first?.message, field: first?.path.join('.') });
    return;
  }

  try {
    const activity = await activitiesService.createActivity(
      req.user!.tenantId,
      req.user!.userId,
      parse.data
    );
    res.status(201).json(activity);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
}

export async function listForLead(req: Request, res: Response): Promise<void> {
  const { leadId } = req.query as { leadId: string };
  if (!leadId) {
    res.status(422).json({ error: 'leadId query parameter is required' });
    return;
  }

  const result = await activitiesService.getActivitiesForLead(leadId, req.user!.tenantId, {
    type: req.query['type'] as string,
    page: req.query['page'] ? Number(req.query['page']) : undefined,
    limit: req.query['limit'] ? Number(req.query['limit']) : undefined,
  });
  res.json(result);
}

export async function recent(req: Request, res: Response): Promise<void> {
  const limit = req.query['limit'] ? Number(req.query['limit']) : 10;
  const activities = await activitiesService.getRecentActivities(
    req.user!.tenantId,
    req.user!.userId,
    req.user!.role
  );
  res.json(activities);
}
