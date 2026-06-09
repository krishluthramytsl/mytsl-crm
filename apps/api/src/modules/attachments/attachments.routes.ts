import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { authenticate } from '../../middleware/auth';
import * as svc from './attachments.service';

const uploadDir = path.join(process.cwd(), 'uploads', 'attachments');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}_${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain', 'text/csv'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error(`File type ${file.mimetype} not allowed`));
  },
});

const router = Router();
router.use(authenticate);

router.get('/', async (req: Request, res: Response) => {
  const { leadId, dealId } = req.query as { leadId?: string; dealId?: string };
  const files = await svc.listAttachments(req.user!.tenantId, { leadId, dealId });
  res.json(files);
});

router.post('/', upload.single('file'), async (req: Request, res: Response) => {
  if (!req.file) { res.status(422).json({ error: 'No file uploaded' }); return; }
  const { leadId, dealId } = req.body as { leadId?: string; dealId?: string };
  const url = `/uploads/attachments/${req.file.filename}`;
  const attachment = await svc.createAttachment(req.user!.tenantId, req.user!.userId, {
    leadId: leadId || undefined,
    dealId: dealId || undefined,
    name: req.file.filename,
    originalName: req.file.originalname,
    url,
    size: req.file.size,
    mimeType: req.file.mimetype,
  });
  res.status(201).json(attachment);
});

router.delete('/:id', async (req: Request, res: Response) => {
  const result = await svc.deleteAttachment(req.params['id']!, req.user!.tenantId);
  if (!result) { res.status(404).json({ error: 'Attachment not found' }); return; }
  try { fs.unlinkSync(result.filePath); } catch {}
  res.json({ success: true });
});

export default router;
