import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/auth';
import * as svc from './templates.service';

const router = Router();
router.use(authenticate);

const bodySchema = z.object({
  name:    z.string().min(1),
  subject: z.string().min(1),
  body:    z.string().min(1),
  tags:    z.array(z.string()).optional(),
});

router.get('/', async (req: Request, res: Response) => {
  res.json(await svc.listTemplates(req.user!.tenantId));
});

router.get('/:id', async (req: Request, res: Response) => {
  const t = await svc.getTemplate(req.params['id']!, req.user!.tenantId);
  if (!t) { res.status(404).json({ error: 'Template not found' }); return; }
  res.json(t);
});

router.post('/', async (req: Request, res: Response) => {
  const parse = bodySchema.safeParse(req.body);
  if (!parse.success) { res.status(422).json({ error: parse.error.errors[0]?.message }); return; }
  res.status(201).json(await svc.createTemplate(req.user!.tenantId, parse.data));
});

router.put('/:id', async (req: Request, res: Response) => {
  const t = await svc.updateTemplate(req.params['id']!, req.user!.tenantId, req.body);
  if (!t) { res.status(404).json({ error: 'Template not found' }); return; }
  res.json(t);
});

router.delete('/:id', async (req: Request, res: Response) => {
  const ok = await svc.deleteTemplate(req.params['id']!, req.user!.tenantId);
  if (!ok) { res.status(404).json({ error: 'Template not found' }); return; }
  res.json({ success: true });
});

export default router;
