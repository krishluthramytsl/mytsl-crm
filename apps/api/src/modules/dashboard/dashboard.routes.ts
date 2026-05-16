import { Router } from 'express';
import { Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import { getDashboardMetrics } from './dashboard.service';

const router = Router();

router.use(authenticate);

router.get('/', async (req: Request, res: Response) => {
  const metrics = await getDashboardMetrics(req.user!.tenantId, req.user!.userId, req.user!.role);
  res.json(metrics);
});

export default router;
