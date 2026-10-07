import { Router, Request, Response } from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { UserRole } from '@bd-crm/shared';
import { authenticate, authorize } from '../../middleware/auth';
import * as svc from './blogs.service';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (IMAGE_TYPES.includes(file.mimetype)) cb(null, true);
    else cb(new Error(`File type ${file.mimetype} not allowed`));
  },
});

// Absolute base URL of this API, shown in the CRM so it can be pasted into the website config
function publicBaseUrl(req: Request): string {
  const configured = process.env['API_PUBLIC_URL'];
  if (configured) return configured.replace(/\/+$/, '');
  const proto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0] ?? req.protocol;
  return `${proto}://${req.get('host')}`;
}

// ─── Authenticated routes — /api/v1/blogs ─────────────────────────────────────

export const blogsRouter = Router();
blogsRouter.use(authenticate);

blogsRouter.get('/', async (req: Request, res: Response) => {
  const status = req.query['status'] as 'draft' | 'published' | undefined;
  res.json(await svc.listPosts(req.user!.tenantId, status === 'draft' || status === 'published' ? status : undefined));
});

blogsRouter.get('/site-key', async (req: Request, res: Response) => {
  res.json({ ...(await svc.getSiteConfig(req.user!.tenantId)), apiBaseUrl: publicBaseUrl(req) });
});

blogsRouter.post('/site-key', authorize(UserRole.ADMIN), async (req: Request, res: Response) => {
  await svc.regenerateSiteKey(req.user!.tenantId);
  res.json({ ...(await svc.getSiteConfig(req.user!.tenantId)), apiBaseUrl: publicBaseUrl(req) });
});

blogsRouter.put('/site-url', authorize(UserRole.ADMIN), async (req: Request, res: Response) => {
  const { siteUrl } = req.body as { siteUrl?: string };
  const saved = await svc.setSiteUrl(req.user!.tenantId, siteUrl ?? '');
  if (siteUrl?.trim() && !saved) { res.status(422).json({ error: 'Enter a full URL, e.g. https://www.example.com' }); return; }
  res.json({ ...(await svc.getSiteConfig(req.user!.tenantId)), apiBaseUrl: publicBaseUrl(req) });
});

blogsRouter.post('/images', upload.single('file'), async (req: Request, res: Response) => {
  if (!req.file) { res.status(422).json({ error: 'No image uploaded' }); return; }
  try {
    res.status(201).json({ url: await svc.uploadImageToSite(req.user!.tenantId, req.file) });
  } catch (err) {
    const known = err instanceof svc.BlogSiteError;
    res.status(known ? 502 : 500).json({ error: known ? (err as Error).message : 'Image upload failed' });
  }
});

blogsRouter.get('/:id', async (req: Request, res: Response) => {
  const post = await svc.getPost(req.user!.tenantId, String(req.params['id']));
  if (!post) { res.status(404).json({ error: 'Post not found' }); return; }
  res.json(post);
});

blogsRouter.post('/', async (req: Request, res: Response) => {
  res.status(201).json(await svc.createPost(req.user!.tenantId, req.body as svc.BlogInput));
});

blogsRouter.put('/:id', async (req: Request, res: Response) => {
  const post = await svc.updatePost(req.user!.tenantId, String(req.params['id']), req.body as svc.BlogInput);
  if (!post) { res.status(404).json({ error: 'Post not found' }); return; }
  res.json(post);
});

blogsRouter.delete('/:id', async (req: Request, res: Response) => {
  const ok = await svc.deletePost(req.user!.tenantId, String(req.params['id']));
  if (!ok) { res.status(404).json({ error: 'Post not found' }); return; }
  res.json({ success: true });
});

// ─── Public routes — /public (website reads, no login) ────────────────────────

export const publicBlogsRouter = Router();

publicBlogsRouter.use(rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests' },
}));

async function requireSiteKey(req: Request, res: Response): Promise<string | null> {
  const key = (req.headers['x-site-key'] as string | undefined) ?? '';
  const tenantId = await svc.tenantIdForKey(key);
  if (!tenantId) { res.status(401).json({ error: 'Invalid site key' }); return null; }
  return tenantId;
}

publicBlogsRouter.get('/blogs', async (req: Request, res: Response) => {
  const tenantId = await requireSiteKey(req, res);
  if (!tenantId) return;
  const page = Math.max(1, parseInt(String(req.query['page'] ?? '1'), 10) || 1);
  const perPage = Math.min(50, Math.max(1, parseInt(String(req.query['perPage'] ?? '9'), 10) || 9));
  const tag = typeof req.query['tag'] === 'string' && req.query['tag'] ? req.query['tag'] : undefined;
  res.json(await svc.listPublished(tenantId, page, perPage, tag));
});

publicBlogsRouter.get('/blogs/:slug', async (req: Request, res: Response) => {
  const tenantId = await requireSiteKey(req, res);
  if (!tenantId) return;
  const post = await svc.getPublishedBySlug(tenantId, String(req.params['slug']));
  if (!post) { res.status(404).json({ error: 'Post not found' }); return; }
  res.json(post);
});
