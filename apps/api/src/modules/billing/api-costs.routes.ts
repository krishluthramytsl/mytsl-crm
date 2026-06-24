import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import { prisma } from '@bd-crm/database';

const router = Router();
router.use(authenticate);

// GET /api/v1/billing/api-costs — full log with pagination
router.get('/', async (req: Request, res: Response) => {
  const { service, from, to, page = '1', limit = '50' } = req.query as Record<string, string>;
  const pageNum  = Math.max(1, parseInt(page) || 1);
  const pageSize = Math.min(200, parseInt(limit) || 50);
  const skip     = (pageNum - 1) * pageSize;

  const where: any = { tenantId: req.user!.tenantId };
  if (service) where.service = service;
  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to)   where.createdAt.lte = new Date(to);
  }

  const [logs, total] = await Promise.all([
    prisma.apiCostLog.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: pageSize }),
    prisma.apiCostLog.count({ where }),
  ]);

  res.json({ logs, total, page: pageNum, pages: Math.ceil(total / pageSize) });
});

// GET /api/v1/billing/api-costs/summary — aggregated by service and by month
router.get('/summary', async (req: Request, res: Response) => {
  const { months = '3' } = req.query as { months?: string };
  const monthsBack = Math.min(12, parseInt(months) || 3);
  const since = new Date();
  since.setMonth(since.getMonth() - monthsBack);

  const tenantId = req.user!.tenantId;

  const [byService, recentLogs] = await Promise.all([
    // Group by service using raw aggregation
    prisma.apiCostLog.groupBy({
      by:    ['service'],
      where: { tenantId, createdAt: { gte: since } },
      _sum:  { estimatedCostUsd: true, requestCount: true },
      _count: { id: true },
      orderBy: { _sum: { estimatedCostUsd: 'desc' } },
    }),
    // Last 200 logs for monthly chart
    prisma.apiCostLog.findMany({
      where:   { tenantId, createdAt: { gte: since } },
      select:  { createdAt: true, estimatedCostUsd: true, service: true },
      orderBy: { createdAt: 'asc' },
      take: 1000,
    }),
  ]);

  // Build monthly buckets
  const monthly: Record<string, { month: string; totalUsd: number; byService: Record<string, number> }> = {};
  for (const log of recentLogs) {
    const key = log.createdAt.toISOString().slice(0, 7); // "YYYY-MM"
    if (!monthly[key]) monthly[key] = { month: key, totalUsd: 0, byService: {} };
    const cost = Number(log.estimatedCostUsd);
    monthly[key]!.totalUsd += cost;
    monthly[key]!.byService[log.service] = (monthly[key]!.byService[log.service] ?? 0) + cost;
  }

  const totalUsd = byService.reduce((s, r) => s + Number(r._sum.estimatedCostUsd ?? 0), 0);
  const totalCalls = byService.reduce((s, r) => s + (r._sum.requestCount ?? 0), 0);

  res.json({
    totalUsd:   +totalUsd.toFixed(6),
    totalCalls,
    byService:  byService.map(r => ({
      service:      r.service,
      totalUsd:     +Number(r._sum.estimatedCostUsd ?? 0).toFixed(6),
      requestCount: r._sum.requestCount ?? 0,
      callCount:    r._count.id,
    })),
    monthly: Object.values(monthly).sort((a, b) => a.month.localeCompare(b.month)),
  });
});

export default router;
