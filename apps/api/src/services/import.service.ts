import fs from 'fs';
import path from 'path';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { prisma } from '../utils/prisma';
import { CreateLeadRequest, LeadSource, LeadStatus, IMPORT } from '@bd-crm/shared';
import { logger } from '../utils/logger';

type FieldKey = keyof CreateLeadRequest;

const LEAD_FIELD_LABELS: Record<string, FieldKey> = {
  firstname: 'firstName',
  first_name: 'firstName',
  'first name': 'firstName',
  lastname: 'lastName',
  last_name: 'lastName',
  'last name': 'lastName',
  email: 'email',
  'email address': 'email',
  phone: 'phone',
  'phone number': 'phone',
  mobile: 'phone',
  company: 'company',
  organization: 'company',
  title: 'title',
  jobtitle: 'title',
  'job title': 'title',
  position: 'title',
  industry: 'industry',
  source: 'source',
  status: 'status',
  score: 'score',
  notes: 'notes',
  note: 'notes',
  website: 'website',
  url: 'website',
  linkedin: 'linkedinUrl',
  linkedinurl: 'linkedinUrl',
  'linkedin url': 'linkedinUrl',
  location: 'location',
  city: 'location',
  country: 'country',
  tags: 'tags',
};

function normalizeHeader(h: string): FieldKey | null {
  return LEAD_FIELD_LABELS[h.toLowerCase().trim()] ?? null;
}

function parseRows(filePath: string, ext: string): Record<string, string>[] {
  if (ext === '.csv') {
    const content = fs.readFileSync(filePath, 'utf8');
    const result = Papa.parse<Record<string, string>>(content, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
    });
    return result.data;
  }

  const wb = XLSX.readFile(filePath);
  const sheet = wb.Sheets[wb.SheetNames[0]!]!;
  return XLSX.utils.sheet_to_json<Record<string, string>>(sheet, { defval: '' });
}

function mapRow(
  row: Record<string, string>,
  mappings: Array<{ csvColumn: string; leadField: FieldKey }>
): Partial<CreateLeadRequest> {
  const result: Partial<CreateLeadRequest> = {};

  for (const { csvColumn, leadField } of mappings) {
    const raw = row[csvColumn]?.trim();
    if (!raw) continue;

    switch (leadField) {
      case 'score':
        (result as any).score = parseInt(raw, 10) || 0;
        break;
      case 'tags':
        (result as any).tags = raw.split(',').map((t) => t.trim()).filter(Boolean);
        break;
      case 'source':
        (result as any).source = Object.values(LeadSource).includes(raw as LeadSource)
          ? raw
          : LeadSource.OTHER;
        break;
      case 'status':
        (result as any).status = Object.values(LeadStatus).includes(raw as LeadStatus)
          ? raw
          : LeadStatus.NEW;
        break;
      default:
        (result as any)[leadField] = raw;
    }
  }

  return result;
}

export function autoDetectMappings(
  headers: string[]
): Array<{ csvColumn: string; leadField: FieldKey }> {
  const mappings: Array<{ csvColumn: string; leadField: FieldKey }> = [];
  for (const h of headers) {
    const field = normalizeHeader(h);
    if (field) mappings.push({ csvColumn: h, leadField: field });
  }
  return mappings;
}

export function getPreviewRows(
  filePath: string,
  ext: string,
  mappings: Array<{ csvColumn: string; leadField: FieldKey }>,
  existingEmails: Set<string>,
  existingPhones: Set<string>
) {
  const rows = parseRows(filePath, ext).slice(0, IMPORT.PREVIEW_ROWS);
  return rows.map((row, i) => {
    const mapped = mapRow(row, mappings);
    const isDuplicate =
      (!!mapped.email && existingEmails.has(mapped.email.toLowerCase())) ||
      (!!mapped.phone && existingPhones.has(mapped.phone));
    return { rowIndex: i, data: row, mapped, isDuplicate };
  });
}

export async function processImportFile(importId: string) {
  const importRecord = await prisma.leadImport.findUniqueOrThrow({ where: { id: importId } });
  const { tenantId, fieldMappings, duplicateAction } = importRecord;

  const uploadDir = path.join(process.cwd(), 'uploads');
  const filePath = path.join(uploadDir, `${importId}`);
  const ext = (importRecord.filename.match(/\.[^.]+$/)?.[0] ?? '.csv').toLowerCase();

  const rows = parseRows(filePath, ext);
  const mappings = fieldMappings as Array<{ csvColumn: string; leadField: FieldKey }>;

  const existingLeads = await prisma.lead.findMany({
    where: { tenantId, isDeleted: false },
    select: { id: true, email: true, phone: true },
  });
  const emailMap = new Map(existingLeads.filter((l) => l.email).map((l) => [l.email!.toLowerCase(), l.id]));
  const phoneMap = new Map(existingLeads.filter((l) => l.phone).map((l) => [l.phone!, l.id]));

  let success = 0;
  let skipped = 0;
  const errors: Array<{ row: number; error: string; data: Record<string, string> }> = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    try {
      const data = mapRow(row, mappings);

      if (!data.firstName && !data.lastName && !data.email && !data.phone) {
        errors.push({ row: i + 2, error: 'Row is empty or unmappable', data: row });
        continue;
      }

      if (!data.email && !data.phone) {
        errors.push({ row: i + 2, error: 'At least email or phone is required', data: row });
        continue;
      }

      const dupeId =
        (data.email && emailMap.get(data.email.toLowerCase())) ||
        (data.phone && phoneMap.get(data.phone));

      if (dupeId) {
        if (duplicateAction === 'skip') {
          skipped++;
          continue;
        }
        if (duplicateAction === 'overwrite') {
          await prisma.lead.update({ where: { id: dupeId }, data: data as any });
          success++;
          continue;
        }
      }

      const lead = await prisma.lead.create({
        data: {
          tenantId,
          firstName: data.firstName ?? '',
          lastName: data.lastName ?? '',
          email: data.email,
          phone: data.phone,
          company: data.company,
          title: data.title,
          industry: data.industry,
          source: (data.source as any) ?? 'csv_import',
          status: (data.status as any) ?? 'new',
          score: data.score ?? 0,
          notes: data.notes,
          website: data.website,
          linkedinUrl: data.linkedinUrl,
          location: data.location,
          country: data.country,
          tags: data.tags ?? [],
        },
      });

      if (lead.email) emailMap.set(lead.email.toLowerCase(), lead.id);
      if (lead.phone) phoneMap.set(lead.phone, lead.id);
      success++;
    } catch (err: any) {
      logger.warn(`Import row ${i + 2} error: ${err.message}`);
      errors.push({ row: i + 2, error: err.message, data: row });
    }
  }

  try { fs.unlinkSync(filePath); } catch {}

  return { success, skipped, errors };
}
