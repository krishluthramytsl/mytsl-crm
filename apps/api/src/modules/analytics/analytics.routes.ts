import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import {
  getConversionFunnel,
  getSourcePerformance,
  getTeamPerformance,
  getActivityBreakdown,
  getRevenueByMonth,
  getRevenueForecast,
} from './analytics.service';

const router = Router();
router.use(authenticate);

router.get('/conversion-funnel', async (req: Request, res: Response) => {
  res.json(await getConversionFunnel(req.user!.tenantId));
});

router.get('/source-performance', async (req: Request, res: Response) => {
  res.json(await getSourcePerformance(req.user!.tenantId));
});

router.get('/team-performance', async (req: Request, res: Response) => {
  res.json(await getTeamPerformance(req.user!.tenantId));
});

router.get('/activity-breakdown', async (req: Request, res: Response) => {
  res.json(await getActivityBreakdown(req.user!.tenantId));
});

router.get('/revenue-by-month', async (req: Request, res: Response) => {
  res.json(await getRevenueByMonth(req.user!.tenantId));
});

router.get('/revenue-forecast', async (req: Request, res: Response) => {
  res.json(await getRevenueForecast(req.user!.tenantId));
});

export default router;
