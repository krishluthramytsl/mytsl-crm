import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import { sendWhatsAppMessage, handleInboundMessage } from './whatsapp.service';
import { logger } from '../../lib/logger';

const router = Router();

// Twilio sends inbound replies here as form-encoded webhooks — no auth (Twilio can't send our JWT)
router.post('/webhook', async (req: Request, res: Response) => {
  try {
    await handleInboundMessage(req.body);
  } catch (err) {
    logger.error('Twilio WhatsApp webhook handling failed', err);
  }
  res.set('Content-Type', 'text/xml').send('<Response></Response>');
});

router.use(authenticate);

router.post('/send', async (req: Request, res: Response) => {
  const { leadId, message } = req.body as { leadId?: string; message?: string };
  if (!leadId || !message?.trim()) { res.status(422).json({ error: 'leadId and message are required' }); return; }
  try {
    const result = await sendWhatsAppMessage({ tenantId: req.user!.tenantId, userId: req.user!.userId, leadId, message: message.trim() });
    res.status(201).json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
