import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { prisma } from '../utils/prisma';
import * as tagsService from '../services/tags.service';

const router = Router();

router.use(authenticate);

router.get('/', async (req, res) => {
  const tags = await tagsService.listTags(req.user!.tenantId);
  res.json(tags);
});

router.post('/', async (req, res) => {
  const { name, color } = req.body as { name: string; color?: string };
  if (!name) { res.status(422).json({ error: 'name is required' }); return; }
  const tag = await tagsService.createTag(req.user!.tenantId, name, color);
  res.status(201).json(tag);
});

router.delete('/:name', async (req, res) => {
  const tag = await tagsService.deleteTag(req.user!.tenantId, req.params['name']!);
  if (!tag) { res.status(404).json({ error: 'Tag not found' }); return; }
  res.json({ success: true });
});

export default router;
