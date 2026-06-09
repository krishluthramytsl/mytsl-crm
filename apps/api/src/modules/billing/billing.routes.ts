import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import * as svc from './billing.service';
import { UserRole } from '@bd-crm/shared';

const router = Router();
router.use(authenticate);

router.get('/status', async (req: Request, res: Response) => {
  const status = await svc.getBillingStatus(req.user!.tenantId);
  res.json(status);
});

router.get('/plans', (_req, res) => {
  res.json(svc.PLANS);
});

router.post('/upgrade', async (req: Request, res: Response) => {
  if (req.user!.role !== UserRole.ADMIN) { res.status(403).json({ error: 'Admin only' }); return; }
  const { plan } = req.body as { plan?: string };
  const valid = Object.keys(svc.PLANS);
  if (!plan || !valid.includes(plan)) { res.status(422).json({ error: `plan must be one of: ${valid.join(', ')}` }); return; }
  const sub = await svc.upgradePlan(req.user!.tenantId, plan as svc.PlanKey);
  res.json(sub);
});

export default router;
