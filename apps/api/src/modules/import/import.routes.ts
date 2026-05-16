import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { Request, Response } from 'express';
import { prisma } from '@bd-crm/database';
import { authenticate } from '../../middleware/auth';
import { importRateLimiter } from '../../middleware/rateLimiter';
import { importQueue } from '../../workers/queues';
import { IMPORT } from '@bd-crm/shared';

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({
  dest: path.join(UPLOAD_DIR, 'tmp'),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, ['.csv', '.xlsx', '.xls'].includes(ext));
  },
});

const router = Router();
router.use(authenticate);

// Upload file → returns importId
router.post('/', importRateLimiter, upload.single('file'), async (req: Request, res: Response) => {
  if (!req.file) { res.status(422).json({ error: 'File is required (csv or xlsx)' }); return; }

  const importRecord = await prisma.leadImport.create({
    data: {
      tenantId: req.user!.tenantId,
      userId: req.user!.userId,
      filename: req.file.originalname,
      status: 'pending',
      duplicateAction: 'skip',
    },
  });

  const destPath = path.join(UPLOAD_DIR, importRecord.id);
  fs.renameSync(req.file.path, destPath);

  res.status(202).json({ importId: importRecord.id, status: 'pending', filename: req.file.originalname });
});

// Get preview + suggested mappings
router.get('/:importId/preview', async (req: Request, res: Response) => {
  const record = await prisma.leadImport.findFirst({ where: { id: req.params['importId']!, tenantId: req.user!.tenantId } });
  if (!record) { res.status(404).json({ error: 'Import not found' }); return; }

  const filePath = path.join(UPLOAD_DIR, record.id);
  if (!fs.existsSync(filePath)) { res.status(404).json({ error: 'File not found' }); return; }

  const ext = path.extname(record.filename).toLowerCase();
  let headers: string[] = [];
  let previewRows: Record<string, string>[] = [];

  if (ext === '.csv') {
    const { parse } = await import('papaparse');
    const content = fs.readFileSync(filePath, 'utf8');
    const result = parse<Record<string, string>>(content, { header: true, preview: 5, skipEmptyLines: true });
    headers = result.meta.fields ?? [];
    previewRows = result.data;
  } else {
    const XLSX = await import('xlsx');
    const wb = XLSX.readFile(filePath);
    const sheet = wb.Sheets[wb.SheetNames[0]!]!;
    const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);
    const firstRow = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1 })[0] ?? [];
    headers = firstRow as string[];
    previewRows = rows.slice(0, 5) as Record<string, string>[];
  }

  const leadFields = ['firstName', 'lastName', 'email', 'phone', 'company', 'title', 'industry', 'source', 'status', 'score', 'notes', 'website', 'linkedinUrl', 'location', 'country'];
  const suggestedMappings: Record<string, string> = {};
  for (const header of headers) {
    const lower = header.toLowerCase().replace(/[\s_-]/g, '');
    const match = leadFields.find((f) => f.toLowerCase() === lower || lower.includes(f.toLowerCase()));
    if (match) suggestedMappings[header] = match;
  }

  res.json({ headers, suggestedMappings, preview: previewRows });
});

// Confirm mappings → start import
router.post('/:importId/confirm', async (req: Request, res: Response) => {
  const { mappings, duplicateAction = 'skip' } = req.body as { mappings: Record<string, string>; duplicateAction?: string };

  const record = await prisma.leadImport.findFirst({ where: { id: req.params['importId']!, tenantId: req.user!.tenantId, status: 'pending' } });
  if (!record) { res.status(404).json({ error: 'Import not found or already started' }); return; }

  const filePath = path.join(UPLOAD_DIR, record.id);
  const ext = path.extname(record.filename).toLowerCase();

  let totalRows = 0;
  if (ext === '.csv') {
    const { parse } = await import('papaparse');
    const content = fs.readFileSync(filePath, 'utf8');
    const result = parse(content, { header: true, skipEmptyLines: true });
    totalRows = result.data.length;
  } else {
    const XLSX = await import('xlsx');
    const wb = XLSX.readFile(filePath);
    const sheet = wb.Sheets[wb.SheetNames[0]!]!;
    totalRows = XLSX.utils.sheet_to_json(sheet).length;
  }

  if (totalRows > IMPORT.MAX_ROWS) { res.status(422).json({ error: `Max ${IMPORT.MAX_ROWS} rows allowed` }); return; }

  const fieldMappings = Object.entries(mappings).map(([csvColumn, leadField]) => ({ csvColumn, leadField }));

  await prisma.leadImport.update({
    where: { id: record.id },
    data: { fieldMappings: fieldMappings as any, duplicateAction, totalRows, status: 'processing' },
  });

  await importQueue.add('process-import', { importId: record.id });
  res.json({ importId: record.id, status: 'processing', totalRows });
});

// Poll status
router.get('/:importId/status', async (req: Request, res: Response) => {
  const record = await prisma.leadImport.findFirst({ where: { id: req.params['importId']!, tenantId: req.user!.tenantId } });
  if (!record) { res.status(404).json({ error: 'Not found' }); return; }
  res.json(record);
});

// Import history
router.get('/', async (req: Request, res: Response) => {
  const records = await prisma.leadImport.findMany({
    where: { tenantId: req.user!.tenantId },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });
  res.json(records);
});

export default router;
