import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import * as tagsService from './tags.service';
import { Request, Response } from 'express';

const router = Router();

router.use(authenticate);

router.get('/', async (req: Request, res: Response) => {
  res.json(await tagsService.listTags(req.user!.tenantId));
});

router.post('/', async (req: Request, res: Response) => {
  const { name, color } = req.body as { name: string; color?: string };
  if (!name) { res.status(422).json({ error: 'name is required' }); return; }
  res.status(201).json(await tagsService.createTag(req.user!.tenantId, name, color));
});

router.delete('/:name', async (req: Request, res: Response) => {
  const tag = await tagsService.deleteTag(req.user!.tenantId, req.params['name']!);
  if (!tag) { res.status(404).json({ error: 'Tag not found' }); return; }
  res.json({ success: true });
});

export default router;
