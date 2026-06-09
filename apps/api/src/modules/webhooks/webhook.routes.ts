import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import { getWebhookConfig, setWebhookConfig, fireWebhook } from './webhook.service';

const router = Router();
router.use(authenticate);

router.get('/config', async (req: Request, res: Response) => {
  const config = await getWebhookConfig(req.user!.tenantId);
  res.json(config ?? { url: '', secret: '', events: [] });
});

router.put('/config', async (req: Request, res: Response) => {
  try {
    const { url, secret, events } = req.body;
    if (!url || !Array.isArray(events)) { res.status(422).json({ error: 'url and events[] required' }); return; }
    await setWebhookConfig(req.user!.tenantId, { url, secret, events });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/test', async (req: Request, res: Response) => {
  try {
    const config = await getWebhookConfig(req.user!.tenantId);
    if (!config?.url) { res.status(400).json({ error: 'No webhook URL configured. Save a URL first.' }); return; }
    // Fire async — don't await so the server doesn't call itself synchronously
    setImmediate(() => fireWebhook(req.user!.tenantId, 'lead.created', {
      id: 'test-123',
      firstName: 'Test',
      lastName: 'Lead',
      company: 'Test Company',
      status: 'new',
      source: 'manual',
      createdAt: new Date().toISOString(),
    }));
    res.json({ success: true, message: `Test payload sent to ${config.url}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
