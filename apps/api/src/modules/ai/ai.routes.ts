import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import { enrichLead, enrichBatch } from './enrichment.service';
import { prisma } from '@bd-crm/database';
import { upsertIcpConfig, getIcpConfig, rescoreAllLeads } from '../leads/icp.service';
import { checkDuplicate } from '../leads/deduplication.service';

const router = Router();
router.use(authenticate);

// Enrich single lead
router.post('/leads/:id/enrich', async (req: Request, res: Response) => {
  try {
    const result = await enrichLead(req.params['id']!, req.user!.tenantId);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Batch enrich
router.post('/leads/enrich/batch', async (req: Request, res: Response) => {
  const { leadIds } = req.body as { leadIds: string[] };
  if (!Array.isArray(leadIds) || leadIds.length === 0) { res.status(422).json({ error: 'leadIds array is required' }); return; }
  if (leadIds.length > 50) { res.status(422).json({ error: 'Max 50 leads per batch' }); return; }
  const results = await enrichBatch(leadIds, req.user!.tenantId);
  res.json(results);
});

// ICP config
router.get('/icp', async (req: Request, res: Response) => {
  const config = await getIcpConfig(req.user!.tenantId);
  res.json(config ?? {});
});

router.put('/icp', async (req: Request, res: Response) => {
  const config = await upsertIcpConfig(req.user!.tenantId, req.body);
  res.json(config);
});

router.post('/icp/rescore', async (req: Request, res: Response) => {
  rescoreAllLeads(req.user!.tenantId).catch(() => {});
  res.json({ message: 'Rescoring all leads in background' });
});

// Duplicate check
router.post('/leads/check-duplicate', async (req: Request, res: Response) => {
  const { email, phone, firstName, lastName } = req.body as { email?: string; phone?: string; firstName: string; lastName: string };
  if (!firstName || !lastName) { res.status(422).json({ error: 'firstName and lastName are required' }); return; }
  const result = await checkDuplicate(req.user!.tenantId, { email, phone, firstName, lastName });
  res.json(result);
});

export default router;
