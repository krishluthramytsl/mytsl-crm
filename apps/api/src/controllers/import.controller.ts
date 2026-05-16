import fs from 'fs';
import path from 'path';
import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import { importQueue } from '../workers/queues';
import { autoDetectMappings, getPreviewRows, processImportFile } from '../services/import.service';
import { IMPORT } from '@bd-crm/shared';

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export async function uploadImport(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    res.status(422).json({ error: 'File is required (csv or xlsx)' });
    return;
  }

  const ext = path.extname(req.file.originalname).toLowerCase();
  if (!['.csv', '.xlsx', '.xls'].includes(ext)) {
    fs.unlinkSync(req.file.path);
    res.status(422).json({ error: 'Only CSV and Excel files are supported' });
    return;
  }

  const { duplicateAction = 'skip', mappings: rawMappings } = req.body as {
    duplicateAction?: string;
    mappings?: string;
  };

  let fieldMappings: Array<{ csvColumn: string; leadField: string }> | undefined;
  if (rawMappings) {
    try {
      fieldMappings = JSON.parse(rawMappings);
    } catch {
      res.status(422).json({ error: 'mappings must be valid JSON' });
      return;
    }
  }

  const importRecord = await prisma.leadImport.create({
    data: {
      tenantId: req.user!.tenantId,
      userId: req.user!.userId,
      filename: req.file.originalname,
      status: 'pending',
      duplicateAction,
      fieldMappings: fieldMappings ?? null,
    },
  });

  const destPath = path.join(UPLOAD_DIR, importRecord.id);
  fs.renameSync(req.file.path, destPath);

  res.status(202).json({ importId: importRecord.id, status: 'pending' });
}

export async function getPreview(req: Request, res: Response): Promise<void> {
  const { importId } = req.params as { importId: string };

  const importRecord = await prisma.leadImport.findFirst({
    where: { id: importId, tenantId: req.user!.tenantId },
  });
  if (!importRecord) { res.status(404).json({ error: 'Import not found' }); return; }

  const ext = path.extname(importRecord.filename).toLowerCase();
  const filePath = path.join(UPLOAD_DIR, importId);

  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'Import file not found' });
    return;
  }

  const { parse } = await import('papaparse');
  let headers: string[] = [];

  if (ext === '.csv') {
    const content = fs.readFileSync(filePath, 'utf8');
    const result = parse<string[]>(content, { preview: 1 });
    headers = result.data[0] ?? [];
  } else {
    const XLSX = await import('xlsx');
    const wb = XLSX.readFile(filePath);
    const sheet = wb.Sheets[wb.SheetNames[0]!]!;
    const rows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1 });
    headers = (rows[0] as string[]) ?? [];
  }

  const autoMappings = autoDetectMappings(headers);

  const existingLeads = await prisma.lead.findMany({
    where: { tenantId: req.user!.tenantId, isDeleted: false },
    select: { email: true, phone: true },
  });
  const emailSet = new Set(existingLeads.filter((l) => l.email).map((l) => l.email!.toLowerCase()));
  const phoneSet = new Set(existingLeads.filter((l) => l.phone).map((l) => l.phone!));

  const previewRows = getPreviewRows(filePath, ext, autoMappings, emailSet, phoneSet);

  res.json({ headers, suggestedMappings: autoMappings, preview: previewRows });
}

export async function confirmImport(req: Request, res: Response): Promise<void> {
  const { importId } = req.params as { importId: string };
  const { mappings, duplicateAction } = req.body as {
    mappings: Array<{ csvColumn: string; leadField: string }>;
    duplicateAction?: string;
  };

  if (!mappings || !Array.isArray(mappings)) {
    res.status(422).json({ error: 'mappings array is required' });
    return;
  }

  const importRecord = await prisma.leadImport.findFirst({
    where: { id: importId, tenantId: req.user!.tenantId, status: 'pending' },
  });
  if (!importRecord) { res.status(404).json({ error: 'Import not found or already started' }); return; }

  const filePath = path.join(UPLOAD_DIR, importId);
  const ext = path.extname(importRecord.filename).toLowerCase();

  const { parse } = await import('papaparse');
  const XLSX = await import('xlsx');
  let totalRows = 0;

  if (ext === '.csv') {
    const content = fs.readFileSync(filePath, 'utf8');
    const result = parse(content, { header: true, skipEmptyLines: true });
    totalRows = result.data.length;
  } else {
    const wb = XLSX.readFile(filePath);
    const sheet = wb.Sheets[wb.SheetNames[0]!]!;
    totalRows = XLSX.utils.sheet_to_json(sheet).length;
  }

  if (totalRows > IMPORT.MAX_ROWS) {
    res.status(422).json({ error: `Max ${IMPORT.MAX_ROWS} rows per import` });
    return;
  }

  await prisma.leadImport.update({
    where: { id: importId },
    data: {
      fieldMappings: mappings as any,
      duplicateAction: duplicateAction ?? 'skip',
      totalRows,
    },
  });

  if (totalRows > IMPORT.QUEUE_THRESHOLD) {
    await importQueue.add('process-import', { importId });
    res.json({ importId, status: 'queued', totalRows, message: 'Processing in background' });
  } else {
    const result = await processImportFile(importId);
    await prisma.leadImport.update({
      where: { id: importId },
      data: {
        status: 'completed',
        successRows: result.success,
        skippedRows: result.skipped,
        errorRows: result.errors.length,
        errorReport: result.errors as any,
        completedAt: new Date(),
      },
    });
    res.json({ importId, status: 'completed', ...result });
  }
}

export async function getImportStatus(req: Request, res: Response): Promise<void> {
  const record = await prisma.leadImport.findFirst({
    where: { id: req.params['importId']!, tenantId: req.user!.tenantId },
  });
  if (!record) { res.status(404).json({ error: 'Import not found' }); return; }
  res.json(record);
}

export async function downloadErrorReport(req: Request, res: Response): Promise<void> {
  const record = await prisma.leadImport.findFirst({
    where: { id: req.params['importId']!, tenantId: req.user!.tenantId },
  });
  if (!record || !record.errorReport) {
    res.status(404).json({ error: 'No error report available' });
    return;
  }

  const errors = record.errorReport as Array<{ row: number; error: string; data: Record<string, string> }>;
  const { unparse } = await import('papaparse');
  const csv = unparse(errors.map((e) => ({ row: e.row, error: e.error, ...e.data })));

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="import-errors-${record.id}.csv"`);
  res.send(csv);
}
