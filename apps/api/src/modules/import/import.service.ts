import fs from 'fs';
import path from 'path';
import { prisma } from '@bd-crm/database';

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

interface ImportResult {
  success: number;
  skipped: number;
  errors: { row: number; reason: string }[];
}

export async function processImportFile(importId: string): Promise<ImportResult> {
  const record = await prisma.leadImport.findUnique({ where: { id: importId } });
  if (!record) throw new Error(`Import record ${importId} not found`);

  const filePath = path.join(UPLOAD_DIR, importId);
  if (!fs.existsSync(filePath)) throw new Error(`File not found for import ${importId}`);

  const ext = path.extname(record.filename).toLowerCase();
  const mappings = (record.fieldMappings as { csvColumn: string; leadField: string }[]) ?? [];
  const duplicateAction = record.duplicateAction ?? 'skip';

  let rows: Record<string, string>[] = [];

  if (ext === '.csv') {
    const { parse } = await import('papaparse');
    const content = fs.readFileSync(filePath, 'utf8');
    const result = parse<Record<string, string>>(content, { header: true, skipEmptyLines: true });
    rows = result.data;
  } else {
    const XLSX = await import('xlsx');
    const wb = XLSX.readFile(filePath);
    const sheet = wb.Sheets[wb.SheetNames[0]!]!;
    rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);
  }

  const result: ImportResult = { success: 0, skipped: 0, errors: [] };

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    try {
      const lead: Record<string, unknown> = { tenantId: record.tenantId, userId: record.userId };
      for (const { csvColumn, leadField } of mappings) {
        if (row[csvColumn] !== undefined) lead[leadField] = row[csvColumn];
      }

      if (!lead['firstName'] && !lead['email']) { result.skipped++; continue; }

      if (!lead['firstName']) lead['firstName'] = 'Unknown';
      if (!lead['lastName']) lead['lastName'] = '';

      if (lead['email'] && duplicateAction !== 'overwrite') {
        const existing = await prisma.lead.findFirst({ where: { tenantId: record.tenantId, email: lead['email'] as string } });
        if (existing) {
          if (duplicateAction === 'skip') { result.skipped++; continue; }
        }
      }

      await prisma.lead.create({ data: lead as any });
      result.success++;
    } catch (err: any) {
      result.errors.push({ row: i + 2, reason: err.message });
    }
  }

  fs.unlink(filePath, () => {});
  return result;
}
