import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import * as svc from './signatures.service';

const router = Router();

// Public sign page routes (no auth — accessed by the signer)
router.get('/sign/:token', async (req: Request, res: Response) => {
  const sig = await svc.getSignatureByToken(req.params['token']!);
  if (!sig) { res.status(404).json({ error: 'Signature request not found or expired' }); return; }
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0] ?? req.socket.remoteAddress;
  const ua = req.headers['user-agent'];
  const updated = await svc.recordView(req.params['token']!, ip, ua);
  res.json(updated);
});

router.post('/sign/:token/submit', async (req: Request, res: Response) => {
  const { signatureData } = req.body as { signatureData?: string };
  if (!signatureData) { res.status(422).json({ error: 'signatureData is required' }); return; }
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0] ?? req.socket.remoteAddress;
  const result = await svc.recordSignature(req.params['token']!, signatureData, ip);
  if (!result) { res.status(400).json({ error: 'Signature already completed or not found' }); return; }
  res.json(result);
});

router.post('/sign/:token/decline', async (req: Request, res: Response) => {
  const { reason } = req.body as { reason?: string };
  const result = await svc.recordDecline(req.params['token']!, reason);
  if (!result) { res.status(400).json({ error: 'Signature already completed or not found' }); return; }
  res.json(result);
});

// Authenticated routes
router.use(authenticate);

router.get('/', async (req: Request, res: Response) => {
  const { leadId } = req.query as { leadId?: string };
  const sigs = await svc.listSignatures(req.user!.tenantId, leadId);
  res.json(sigs);
});

router.get('/stats', async (req: Request, res: Response) => {
  res.json(await svc.getSignatureStats(req.user!.tenantId));
});

router.get('/:id', async (req: Request, res: Response) => {
  const sig = await svc.getSignature(req.user!.tenantId, req.params['id']!);
  if (!sig) { res.status(404).json({ error: 'Signature request not found' }); return; }
  res.json(sig);
});

router.post('/', async (req: Request, res: Response) => {
  const { leadId, title, signerName, signerEmail, quoteId } = req.body;
  if (!leadId || !title || !signerName || !signerEmail) {
    res.status(422).json({ error: 'leadId, title, signerName, signerEmail are required' }); return;
  }
  const sig = await svc.createSignature(req.user!.tenantId, { leadId, title, signerName, signerEmail, quoteId });
  res.status(201).json(sig);
});

router.post('/:id/send', async (req: Request, res: Response) => {
  const result = await svc.sendSignatureRequest(req.user!.tenantId, req.params['id']!, req.user!.userId);
  if (!result) { res.status(404).json({ error: 'Signature request not found' }); return; }
  res.json(result);
});

router.delete('/:id', async (req: Request, res: Response) => {
  const result = await svc.deleteSignature(req.user!.tenantId, req.params['id']!);
  if (!result) { res.status(404).json({ error: 'Not found' }); return; }
  res.json({ success: true });
});

export default router;
