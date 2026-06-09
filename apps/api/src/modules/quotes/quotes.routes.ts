import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import * as svc from './quotes.service';
import { logger } from '../../lib/logger';

const router = Router();
router.use(authenticate);

router.get('/', async (req: Request, res: Response) => {
  const { leadId } = req.query as { leadId?: string };
  const quotes = await svc.listQuotes(req.user!.tenantId, leadId);
  res.json(quotes);
});

router.get('/stats', async (req: Request, res: Response) => {
  const stats = await svc.getQuoteStats(req.user!.tenantId);
  res.json(stats);
});

router.get('/:id', async (req: Request, res: Response) => {
  const quote = await svc.getQuote(req.user!.tenantId, req.params['id']!);
  if (!quote) { res.status(404).json({ error: 'Quote not found' }); return; }
  res.json(quote);
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const { leadId, title, items, taxRate, currency, notes } = req.body;
    if (!leadId || !title) { res.status(422).json({ error: 'leadId and title are required' }); return; }
    if (!Array.isArray(items) || items.length === 0) { res.status(422).json({ error: 'At least one line item is required' }); return; }
    const quote = await svc.createQuote(req.user!.tenantId, { leadId, title, items, taxRate, currency, notes });
    res.status(201).json(quote);
  } catch (err: any) {
    logger.error('createQuote error', err);
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req: Request, res: Response) => {
  const quote = await svc.updateQuote(req.user!.tenantId, req.params['id']!, req.body);
  if (!quote) { res.status(404).json({ error: 'Quote not found' }); return; }
  res.json(quote);
});

router.delete('/:id', async (req: Request, res: Response) => {
  const result = await svc.deleteQuote(req.user!.tenantId, req.params['id']!);
  if (!result) { res.status(404).json({ error: 'Quote not found' }); return; }
  res.json({ success: true });
});

router.post('/:id/send', async (req: Request, res: Response) => {
  const result = await svc.sendQuote(req.user!.tenantId, req.params['id']!, req.user!.userId);
  if (!result) { res.status(404).json({ error: 'Quote not found' }); return; }
  res.json(result);
});

router.post('/:id/payment-link', async (req: Request, res: Response) => {
  try {
    const result = await svc.createPaymentLink(req.user!.tenantId, req.params['id']!);
    if (!result) { res.status(404).json({ error: 'Quote not found' }); return; }
    res.json(result);
  } catch (err: any) {
    logger.error('Razorpay payment link error', err);
    res.status(502).json({ error: err.message ?? 'Failed to create payment link' });
  }
});

router.put('/:id/status', async (req: Request, res: Response) => {
  const { status } = req.body as { status?: string };
  const allowed = ['draft', 'sent', 'viewed', 'accepted', 'declined'];
  if (!status || !allowed.includes(status)) { res.status(422).json({ error: `status must be one of: ${allowed.join(', ')}` }); return; }
  const quote = await svc.updateQuote(req.user!.tenantId, req.params['id']!, { status });
  if (!quote) { res.status(404).json({ error: 'Quote not found' }); return; }
  res.json(quote);
});

export default router;
