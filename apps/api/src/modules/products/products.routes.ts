import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/auth';
import * as svc from './products.service';

const schema = z.object({
  name:        z.string().min(1),
  description: z.string().optional(),
  price:       z.coerce.number().min(0).default(0),
  unit:        z.string().optional(),
  currency:    z.string().length(3).optional(),
  category:    z.string().optional(),
});

const router = Router();
router.use(authenticate);

router.get('/', async (req: Request, res: Response) => {
  const activeOnly = req.query['active'] === 'true';
  res.json(await svc.listProducts(req.user!.tenantId, activeOnly));
});

router.post('/', async (req: Request, res: Response) => {
  const p = schema.safeParse(req.body);
  if (!p.success) { res.status(422).json({ error: p.error.errors[0]?.message }); return; }
  res.status(201).json(await svc.createProduct(req.user!.tenantId, p.data));
});

router.put('/:id', async (req: Request, res: Response) => {
  const product = await svc.updateProduct(req.params['id']!, req.user!.tenantId, req.body);
  if (!product) { res.status(404).json({ error: 'Product not found' }); return; }
  res.json(product);
});

router.delete('/:id', async (req: Request, res: Response) => {
  const ok = await svc.deleteProduct(req.params['id']!, req.user!.tenantId);
  if (!ok) { res.status(404).json({ error: 'Product not found' }); return; }
  res.json({ success: true });
});

export default router;
