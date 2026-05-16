import { Request, Response } from 'express';
import { z } from 'zod';
import { DealStage } from '@bd-crm/shared';
import * as dealsService from './deals.service';

const createSchema = z.object({
  leadId: z.string().min(1),
  title: z.string().min(1),
  value: z.number().min(0).optional(),
  currency: z.string().length(3).optional(),
  stage: z.nativeEnum(DealStage).optional(),
  probability: z.number().int().min(0).max(100).optional(),
  expectedCloseDate: z.string().optional(),
  assignedTo: z.string().optional(),
});

export async function list(req: Request, res: Response): Promise<void> {
  const { stage, leadId, assignedTo } = req.query as { stage?: string; leadId?: string; assignedTo?: string };
  const result = await dealsService.listDeals(req.user!.tenantId, { stage, leadId, assignedTo });
  res.json(result);
}

export async function pipeline(req: Request, res: Response): Promise<void> {
  const result = await dealsService.getPipelineByStage(req.user!.tenantId);
  res.json(result);
}

export async function getById(req: Request, res: Response): Promise<void> {
  const deal = await dealsService.getDealById(req.params['id']!, req.user!.tenantId);
  if (!deal) { res.status(404).json({ error: 'Deal not found' }); return; }
  res.json(deal);
}

export async function create(req: Request, res: Response): Promise<void> {
  const parse = createSchema.safeParse(req.body);
  if (!parse.success) { const first = parse.error.errors[0]; res.status(422).json({ error: first?.message ?? 'Validation failed', field: first?.path.join('.') }); return; }
  try {
    const deal = await dealsService.createDeal(req.user!.tenantId, parse.data);
    res.status(201).json(deal);
  } catch (err: any) { res.status(400).json({ error: err.message }); }
}

export async function update(req: Request, res: Response): Promise<void> {
  const deal = await dealsService.updateDeal(req.params['id']!, req.user!.tenantId, req.body);
  if (!deal) { res.status(404).json({ error: 'Deal not found' }); return; }
  res.json(deal);
}

export async function moveStage(req: Request, res: Response): Promise<void> {
  const { stage } = req.body as { stage: string };
  if (!Object.values(DealStage).includes(stage as DealStage)) { res.status(422).json({ error: 'Invalid stage', field: 'stage' }); return; }
  const deal = await dealsService.moveDealStage(req.params['id']!, req.user!.tenantId, stage);
  if (!deal) { res.status(404).json({ error: 'Deal not found' }); return; }
  res.json(deal);
}

export async function remove(req: Request, res: Response): Promise<void> {
  const deal = await dealsService.deleteDeal(req.params['id']!, req.user!.tenantId);
  if (!deal) { res.status(404).json({ error: 'Deal not found' }); return; }
  res.json({ success: true });
}
