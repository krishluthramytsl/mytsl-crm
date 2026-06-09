import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../../middleware/auth';
import * as svc from './goals.service';

const upsertSchema = z.object({
  userId:      z.string().min(1),
  type:        z.enum(['revenue', 'calls', 'emails', 'deals', 'tasks', 'leads']),
  targetValue: z.coerce.number().min(0),
  period:      z.string().regex(/^\d{4}-\d{2}$/, 'period must be YYYY-MM'),
});

const router = Router();
router.use(authenticate);

// List goals — admin/manager see all, rep sees own
router.get('/', async (req: Request, res: Response) => {
  const { period } = req.query as { period?: string };
  const userId = req.user!.role === 'sales_rep' ? req.user!.userId : (req.query['userId'] as string | undefined);
  res.json(await svc.listGoals(req.user!.tenantId, period, userId));
});

// Get goals with computed actuals for a given period
router.get('/with-actuals', async (req: Request, res: Response) => {
  const { period, userId: qUserId } = req.query as { period?: string; userId?: string };
  const targetPeriod = period ?? new Date().toISOString().slice(0, 7);
  const uid = req.user!.role === 'sales_rep' ? req.user!.userId : qUserId;
  const goals = await svc.listGoals(req.user!.tenantId, targetPeriod, uid);
  const withActuals = await Promise.all(
    goals.map(async (g) => ({
      ...g,
      currentValue: await svc.computeActual(req.user!.tenantId, g.userId, g.type, g.period),
    }))
  );
  res.json(withActuals);
});

// Upsert goal — admin/manager only
router.post('/', authorize('admin', 'manager'), async (req: Request, res: Response) => {
  const p = upsertSchema.safeParse(req.body);
  if (!p.success) { res.status(422).json({ error: p.error.errors[0]?.message }); return; }
  res.status(201).json(await svc.upsertGoal(req.user!.tenantId, p.data));
});

// Delete goal — admin/manager only
router.delete('/:id', authorize('admin', 'manager'), async (req: Request, res: Response) => {
  const ok = await svc.deleteGoal(req.params['id']!, req.user!.tenantId);
  if (!ok) { res.status(404).json({ error: 'Goal not found' }); return; }
  res.json({ success: true });
});

export default router;
