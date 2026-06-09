import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/auth';
import * as svc from './sequences.service';

const router = Router();
router.use(authenticate);

const stepSchema = z.discriminatedUnion('type', [
  z.object({ id: z.string(), type: z.literal('email'), templateId: z.string().optional(), subject: z.string().optional(), body: z.string().optional() }),
  z.object({ id: z.string(), type: z.literal('wait'), days: z.number().int().min(1).max(365) }),
]);

const sequenceSchema = z.object({
  name:  z.string().min(1),
  steps: z.array(stepSchema).min(1),
});

// List
router.get('/', async (req: Request, res: Response) => {
  res.json(await svc.listSequences(req.user!.tenantId));
});

// Get one
router.get('/:id', async (req: Request, res: Response) => {
  const s = await svc.getSequence(req.params['id']!, req.user!.tenantId);
  if (!s) { res.status(404).json({ error: 'Sequence not found' }); return; }
  res.json(s);
});

// Create
router.post('/', async (req: Request, res: Response) => {
  const parse = sequenceSchema.safeParse(req.body);
  if (!parse.success) { res.status(422).json({ error: parse.error.errors[0]?.message }); return; }
  res.status(201).json(await svc.createSequence(req.user!.tenantId, parse.data as any));
});

// Update
router.put('/:id', async (req: Request, res: Response) => {
  const s = await svc.updateSequence(req.params['id']!, req.user!.tenantId, req.body);
  if (!s) { res.status(404).json({ error: 'Sequence not found' }); return; }
  res.json(s);
});

// Delete
router.delete('/:id', async (req: Request, res: Response) => {
  const ok = await svc.deleteSequence(req.params['id']!, req.user!.tenantId);
  if (!ok) { res.status(404).json({ error: 'Sequence not found' }); return; }
  res.json({ success: true });
});

// Enrollments
router.get('/:id/enrollments', async (req: Request, res: Response) => {
  res.json(await svc.getEnrollments(req.params['id']!, req.user!.tenantId));
});

router.post('/:id/enroll', async (req: Request, res: Response) => {
  const { leadIds } = req.body as { leadIds?: string[] };
  if (!Array.isArray(leadIds) || leadIds.length === 0) { res.status(422).json({ error: 'leadIds array required' }); return; }
  try {
    const result = await svc.enrollLeads(req.params['id']!, req.user!.tenantId, req.user!.userId, leadIds);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/:id/unenroll/:leadId', async (req: Request, res: Response) => {
  await svc.unenrollLead(req.params['id']!, req.params['leadId']!, req.user!.tenantId);
  res.json({ success: true });
});

export default router;
