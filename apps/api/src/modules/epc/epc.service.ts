import { Prisma } from '@bd-crm/database';
import { prisma } from '@bd-crm/database';
import type { EpcCertificateDetail, EpcSearchInput, EpcSearchResult } from './lib/epc-types';
import { createEpcProvider } from './lib/epc-provider';
import { certificateToPrismaData, manualDataToCertificate, normalizeCertificate, normalizePostcode } from './lib/epc-mapper';
import { epcCertificateInputSchema, epcSearchSchema, manualEpcSchema } from './lib/epc-validation';
import { calculateValidUntil, getEpcStatus, getExpiryAlertWindow, isRenewalStatus } from './lib/epc-utils';

// ─── Search ───────────────────────────────────────────────────────────────────

export async function searchEpc(tenantId: string, rawInput: unknown) {
  const parsed = epcSearchSchema.safeParse(rawInput);
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors, status: 400 };

  const input: EpcSearchInput = parsed.data;
  const provider = createEpcProvider();
  const query = [input.houseNumber, input.address].filter(Boolean).join(' ');

  try {
    const results = await provider.searchByPostcode(input);
    const ranked = results.map((r) => ({
      ...r,
      postcode: r.postcode ? normalizePostcode(r.postcode) : input.postcode,
      status: getEpcStatus({ validUntil: r.validUntil, source: r.source }),
    }));

    await prisma.epcSearchLog.create({
      data: {
        tenantId,
        postcode: input.postcode,
        query,
        resultCount: ranked.length,
        status: ranked.length > 1 ? 'MULTIPLE_MATCHES' : ranked.length === 1 ? 'FOUND' : 'NOT_FOUND',
      },
    }).catch(() => {});

    return { data: { count: ranked.length, results: ranked } };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to search EPC records.';
    await prisma.epcSearchLog.create({
      data: { tenantId, postcode: input.postcode, query, resultCount: 0, status: 'API_ERROR', error: message },
    }).catch(() => {});
    return { error: message, status: 502 };
  }
}

// ─── Save from search result ──────────────────────────────────────────────────

export async function saveEpcRecord(tenantId: string, createdById: string, rawBody: unknown) {
  const parsed = epcCertificateInputSchema.safeParse(rawBody);
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors, status: 400 };

  try {
    const certificate = normalizeCertificate(parsed.data as Partial<EpcCertificateDetail>, 'EPC_API');
    const data = { ...certificateToPrismaData(certificate), tenantId, createdById };

    let record;
    if (data.lmkKey) {
      record = await prisma.epcRecord.upsert({
        where: { tenantId_lmkKey: { tenantId, lmkKey: data.lmkKey } },
        create: data,
        update: data,
      });
    } else {
      record = await prisma.epcRecord.create({ data });
    }

    return { data: record };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return { error: 'A record with this certificate identifier already exists.', status: 409 };
    }
    return { error: err instanceof Error ? err.message : 'Unable to save EPC record.', status: 500 };
  }
}

// ─── Manual entry ─────────────────────────────────────────────────────────────

export async function createManualEpcRecord(tenantId: string, createdById: string, rawBody: unknown) {
  const parsed = manualEpcSchema.safeParse(rawBody);
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors, status: 400 };

  try {
    const certificate = manualDataToCertificate(parsed.data);
    const record = await prisma.epcRecord.create({
      data: { ...certificateToPrismaData(certificate), tenantId, createdById },
    });
    return { data: record, status: 201 };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to save manual EPC record.', status: 500 };
  }
}

// ─── List records ─────────────────────────────────────────────────────────────

export async function listEpcRecords(tenantId: string, query: Record<string, string | undefined>, isAdmin: boolean, userId: string) {
  const search = query.search?.trim();
  const status = query.status;
  const renewalStatus = query.renewalStatus;
  const page = Math.max(1, Number(query.page ?? '1') || 1);
  const take = Math.min(50, Math.max(1, Number(query.take ?? '12') || 12));
  const skip = (page - 1) * take;

  const tenantWhere: Prisma.EpcRecordWhereInput = { tenantId };

  const statusWhere: Prisma.EpcRecordWhereInput = (() => {
    if (!status || status === 'all') return {};
    if (status === 'expiring') {
      const { from, to } = getExpiryAlertWindow();
      return { validUntil: { gte: from, lte: to } };
    }
    if (status === 'manual') return { OR: [{ source: 'MANUAL' }, { status: 'MANUAL_ENTRY' }] };
    if (status === 'api') return { source: 'EPC_API' };
    return { status: status.toUpperCase() };
  })();

  const renewalWhere: Prisma.EpcRecordWhereInput =
    renewalStatus && isRenewalStatus(renewalStatus) ? { renewalStatus } : {};

  const searchWhere: Prisma.EpcRecordWhereInput = search
    ? {
        OR: [
          { postcode: { contains: search, mode: 'insensitive' } },
          { address: { contains: search, mode: 'insensitive' } },
          { currentEnergyRating: { contains: search, mode: 'insensitive' } },
          { propertyType: { contains: search, mode: 'insensitive' } },
          { assessorName: { contains: search, mode: 'insensitive' } },
        ],
      }
    : {};

  const where: Prisma.EpcRecordWhereInput = {
    AND: [tenantWhere, statusWhere, renewalWhere, searchWhere],
  };

  try {
    const [records, total] = await Promise.all([
      prisma.epcRecord.findMany({
        where,
        orderBy: status === 'expiring' ? { validUntil: 'asc' } : { createdAt: 'desc' },
        skip,
        take,
        include: {
          createdBy: { select: { id: true, name: true, email: true } },
        },
      }),
      prisma.epcRecord.count({ where }),
    ]);

    return { data: { records, pagination: { page, take, total, pageCount: Math.ceil(total / take) } } };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to load EPC records.', status: 500 };
  }
}

// ─── Get single record ────────────────────────────────────────────────────────

export async function getEpcRecord(tenantId: string, id: string) {
  try {
    const record = await prisma.epcRecord.findFirst({
      where: { id, tenantId },
      include: { createdBy: { select: { id: true, name: true, email: true } } },
    });

    if (!record) return { error: 'EPC record not found.', status: 404 };
    return { data: record };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to load EPC record.', status: 500 };
  }
}

// ─── Update record ────────────────────────────────────────────────────────────

export async function updateEpcRecord(tenantId: string, id: string, rawBody: unknown) {
  const parsed = manualEpcSchema.safeParse(rawBody);
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors, status: 400 };

  try {
    const existing = await prisma.epcRecord.findFirst({ where: { id, tenantId } });
    if (!existing) return { error: 'EPC record not found.', status: 404 };

    const certificate = manualDataToCertificate(parsed.data);
    const data = certificateToPrismaData({
      ...certificate,
      source: existing.source === 'EPC_API' ? 'EPC_API' : 'MANUAL',
      rawApiResponse: existing.rawApiResponse ?? certificate.rawApiResponse,
    });

    const record = await prisma.epcRecord.update({
      where: { id },
      data: { ...data, lmkKey: existing.lmkKey },
      include: { createdBy: { select: { id: true, name: true, email: true } } },
    });

    return { data: record };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update EPC record.', status: 500 };
  }
}

// ─── Delete record ────────────────────────────────────────────────────────────

export async function deleteEpcRecord(tenantId: string, id: string) {
  try {
    const existing = await prisma.epcRecord.findFirst({ where: { id, tenantId }, select: { id: true } });
    if (!existing) return { error: 'EPC record not found.', status: 404 };
    await prisma.epcRecord.delete({ where: { id } });
    return { data: { success: true } };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to delete EPC record.', status: 500 };
  }
}

// ─── Certificate detail ───────────────────────────────────────────────────────

export async function getCertificateDetail(tenantId: string, id: string) {
  const provider = createEpcProvider();
  try {
    const certificate = await provider.getCertificateById(id);
    if (!certificate) return { error: 'Certificate not found.', status: 404 };
    return { data: { certificate } };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to load certificate.', status: 502 };
  }
}

// ─── Stats ────────────────────────────────────────────────────────────────────

export async function getEpcStats(tenantId: string) {
  try {
    const { from, to } = getExpiryAlertWindow(30);
    const [total, valid, expired, expiringSoon, manual] = await Promise.all([
      prisma.epcRecord.count({ where: { tenantId } }),
      prisma.epcRecord.count({ where: { tenantId, status: 'VALID' } }),
      prisma.epcRecord.count({ where: { tenantId, status: 'EXPIRED' } }),
      prisma.epcRecord.count({ where: { tenantId, validUntil: { gte: from, lte: to } } }),
      prisma.epcRecord.count({ where: { tenantId, source: 'MANUAL' } }),
    ]);
    return { data: { total, valid, expired, expiringSoon, manual } };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to load EPC stats.', status: 500 };
  }
}
