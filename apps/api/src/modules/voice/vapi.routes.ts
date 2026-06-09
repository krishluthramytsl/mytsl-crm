import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import { startOutboundCall, listCalls, getCall, handleVapiWebhook } from './vapi.service';
import { logger } from '../../lib/logger';

const router = Router();

// Vapi sends call events here — no auth (Vapi can't send our JWT), correlated via vapiCallId
router.post('/webhook', async (req: Request, res: Response) => {
  try {
    await handleVapiWebhook(req.body);
  } catch (err) {
    logger.error('Vapi webhook handling failed', err);
  }
  res.json({ received: true });
});

router.use(authenticate);

router.post('/calls', async (req: Request, res: Response) => {
  const { leadId } = req.body as { leadId?: string };
  if (!leadId) { res.status(422).json({ error: 'leadId is required' }); return; }
  try {
    const call = await startOutboundCall({ tenantId: req.user!.tenantId, userId: req.user!.userId, leadId });
    res.status(201).json(call);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/calls', async (req: Request, res: Response) => {
  const { leadId } = req.query as { leadId?: string };
  const calls = await listCalls(req.user!.tenantId, leadId);
  res.json({ calls });
});

router.get('/calls/:id', async (req: Request, res: Response) => {
  try {
    const call = await getCall(req.user!.tenantId, req.params['id']!);
    res.json(call);
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

export default router;
