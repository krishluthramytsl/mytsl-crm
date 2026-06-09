import { Prisma } from '@bd-crm/database';
import type { EpcCertificateDetail, EpcSearchResult, EpcSource } from './epc-types';
import { calculateValidUntil, getEpcStatus, parseDate } from './epc-utils';

type RawEpcRecord = Record<string, unknown>;

function text(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const normalized = String(value).trim();
  return normalized || null;
}

function valueText(value: unknown): string | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const data = value as Record<string, unknown>;
    if ('value' in data) return text(data.value);
  }
  return text(value);
}

function numberValue(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function intValue(value: unknown): number | null {
  const parsed = numberValue(value);
  return parsed === null ? null : Math.round(parsed);
}

function pick(raw: RawEpcRecord, keys: string[]): unknown {
  for (const key of keys) {
    if (raw[key] !== undefined && raw[key] !== null && raw[key] !== '') return raw[key];
  }
  return undefined;
}

export function normalizePostcode(postcode: string): string {
  const compact = postcode.toUpperCase().replace(/\s+/g, '').trim();
  if (compact.length <= 3) return compact;
  return `${compact.slice(0, -3)} ${compact.slice(-3)}`;
}

export function mapProviderRecord(raw: RawEpcRecord): EpcSearchResult {
  const lodgementDate = text(pick(raw, ['lodgement-date', 'lodgementDate', 'lodgement_date', 'registration_date', 'completion_date']));
  const assessmentDate = text(pick(raw, ['assessmentDate', 'assessment-date', 'assessment_date', 'inspection_date']));
  const certificateDate = text(pick(raw, ['certificateDate', 'certificate-date', 'certificate_date', 'registration_date', 'completion_date']));
  const validUntil = calculateValidUntil(lodgementDate, text(pick(raw, ['valid-until', 'validUntil', 'expiry-date', 'expiryDate', 'expiry_date'])));
  const source: EpcSource = 'EPC_API';
  const address1 = text(pick(raw, ['address1', 'address-1', 'address_line_1', 'addressLine1']));
  const address2 = text(pick(raw, ['address2', 'address-2', 'address_line_2', 'addressLine2']));
  const address3 = text(pick(raw, ['address3', 'address-3', 'address_line_3', 'addressLine3']));
  const town = text(pick(raw, ['posttown', 'postTown', 'town', 'post_town']));
  const postcode = normalizePostcode(text(pick(raw, ['postcode', 'POSTCODE'])) ?? '');
  const address = text(pick(raw, ['address', 'ADDRESS'])) ?? [address1, address2, address3, town, postcode].filter(Boolean).join(', ');

  return {
    postcode, address, address1, address2, address3, town,
    county: text(pick(raw, ['county'])),
    uprn: text(pick(raw, ['uprn', 'UPRN'])),
    lmkKey: text(pick(raw, ['lmk-key', 'lmkKey', 'lmk_key'])),
    certificateNumber: text(pick(raw, ['building-reference-number', 'certificateNumber', 'certificate-number', 'certificate_number'])),
    certificateUrl: text(pick(raw, ['certificate-url', 'certificateUrl'])),
    assessorName: text(pick(raw, ['assessorName', 'assessor-name', 'assessor_name'])),
    assessorTelephone: text(pick(raw, ['assessorTelephone', 'assessor-telephone', 'assessor_telephone'])),
    assessorEmail: text(pick(raw, ['assessorEmail', 'assessor-email', 'assessor_email'])),
    accreditationScheme: text(pick(raw, ['accreditationScheme', 'accreditation-scheme', 'accreditation_scheme'])),
    accreditationAssessorId: text(pick(raw, ['accreditationAssessorId', 'assessor-id', 'assessor_id', 'assessorId'])),
    accreditationTelephone: text(pick(raw, ['accreditationTelephone', 'accreditation-telephone', 'accreditation_telephone'])),
    accreditationEmail: text(pick(raw, ['accreditationEmail', 'accreditation-email', 'accreditation_email'])),
    assessorDeclaration: text(pick(raw, ['assessorDeclaration', 'assessor-declaration', 'assessor_declaration'])),
    assessmentDate, certificateDate,
    assessmentType: text(pick(raw, ['assessmentType', 'assessment-type', 'assessment_type'])),
    propertyType: valueText(pick(raw, ['dwelling_type', 'dwellingType'])) ?? text(pick(raw, ['property-type', 'propertyType'])),
    builtForm: text(pick(raw, ['built-form', 'builtForm', 'built_form'])),
    totalFloorArea: numberValue(pick(raw, ['total-floor-area', 'totalFloorArea', 'total_floor_area'])),
    currentEnergyRating: text(pick(raw, ['current-energy-rating', 'currentEnergyRating', 'currentEnergyEfficiencyBand', 'current_energy_efficiency_band'])),
    currentEnergyScore: intValue(pick(raw, ['current-energy-efficiency', 'currentEnergyScore', 'currentEnergyEfficiency', 'current_energy_efficiency'])),
    potentialEnergyRating: text(pick(raw, ['potential-energy-rating', 'potentialEnergyRating', 'potentialEnergyEfficiencyBand', 'potential_energy_efficiency_band'])),
    potentialEnergyScore: intValue(pick(raw, ['potential-energy-efficiency', 'potentialEnergyScore', 'potentialEnergyEfficiency', 'potential_energy_efficiency'])),
    lodgementDate, inspectionDate: text(pick(raw, ['inspection-date', 'inspectionDate', 'inspection_date'])),
    validUntil,
    certificateImageUrl: text(pick(raw, ['certificate-image-url', 'certificateImageUrl'])),
    certificatePdfUrl: text(pick(raw, ['certificate-pdf-url', 'certificatePdfUrl'])),
    source, status: getEpcStatus({ validUntil, source }),
    matchConfidence: numberValue(pick(raw, ['matchConfidence'])),
    rawApiResponse: raw,
  };
}

export function normalizeCertificate(input: Partial<EpcCertificateDetail>, source: EpcSource): EpcCertificateDetail {
  const validUntil = calculateValidUntil(input.lodgementDate ?? null, input.validUntil ?? null);
  const postcode = input.postcode ? normalizePostcode(String(input.postcode)) : null;
  return {
    ...input, postcode,
    totalFloorArea: numberValue(input.totalFloorArea),
    currentEnergyScore: intValue(input.currentEnergyScore),
    potentialEnergyScore: intValue(input.potentialEnergyScore),
    validUntil, source,
    status: getEpcStatus({ validUntil, source }),
  } as EpcCertificateDetail;
}

export function certificateToPrismaData(input: EpcCertificateDetail): Omit<Prisma.EpcRecordUncheckedCreateInput, 'tenantId'> {
  const source = input.source ?? 'EPC_API';
  const validUntil = calculateValidUntil(input.lodgementDate ?? null, input.validUntil ?? null);
  const status = getEpcStatus({ validUntil, source });
  const rawApiResponse = input.rawApiResponse === undefined ? undefined : (input.rawApiResponse as Prisma.InputJsonValue);

  return {
    postcode: input.postcode ? normalizePostcode(String(input.postcode)) : null,
    address: input.address ?? null,
    address1: input.address1 ?? null,
    address2: input.address2 ?? null,
    address3: input.address3 ?? null,
    town: input.town ?? null,
    county: input.county ?? null,
    uprn: input.uprn ?? null,
    lmkKey: input.lmkKey || null,
    certificateNumber: input.certificateNumber ?? null,
    certificateUrl: input.certificateUrl ?? null,
    assessorName: input.assessorName ?? null,
    assessorTelephone: input.assessorTelephone ?? null,
    assessorEmail: input.assessorEmail ?? null,
    accreditationScheme: input.accreditationScheme ?? null,
    accreditationAssessorId: input.accreditationAssessorId ?? null,
    accreditationTelephone: input.accreditationTelephone ?? null,
    accreditationEmail: input.accreditationEmail ?? null,
    assessorDeclaration: input.assessorDeclaration ?? null,
    assessmentDate: parseDate(input.assessmentDate ?? null),
    certificateDate: parseDate(input.certificateDate ?? null),
    assessmentType: input.assessmentType ?? null,
    propertyType: input.propertyType ?? null,
    builtForm: input.builtForm ?? null,
    totalFloorArea: input.totalFloorArea ?? null,
    currentEnergyRating: input.currentEnergyRating ? String(input.currentEnergyRating).toUpperCase() : null,
    currentEnergyScore: input.currentEnergyScore ?? null,
    potentialEnergyRating: input.potentialEnergyRating ? String(input.potentialEnergyRating).toUpperCase() : null,
    potentialEnergyScore: input.potentialEnergyScore ?? null,
    lodgementDate: parseDate(input.lodgementDate ?? null),
    inspectionDate: parseDate(input.inspectionDate ?? null),
    validUntil,
    certificateImageUrl: input.certificateImageUrl ?? null,
    certificatePdfUrl: input.certificatePdfUrl ?? null,
    source, status,
    matchConfidence: input.matchConfidence ?? null,
    rawApiResponse,
  };
}

export function manualDataToCertificate(input: Record<string, unknown>): EpcCertificateDetail {
  const source: EpcSource = 'MANUAL';
  return normalizeCertificate({
    postcode: text(input.postcode),
    address: text(input.address),
    address1: text(input.address1),
    address2: text(input.address2),
    address3: text(input.address3),
    town: text(input.town),
    county: text(input.county),
    uprn: text(input.uprn),
    certificateNumber: text(input.certificateNumber),
    certificateUrl: text(input.certificateUrl),
    assessorName: text(input.assessorName),
    assessorTelephone: text(input.assessorTelephone),
    assessorEmail: text(input.assessorEmail),
    propertyType: text(input.propertyType),
    builtForm: text(input.builtForm),
    totalFloorArea: numberValue(input.totalFloorArea),
    currentEnergyRating: text(input.currentEnergyRating),
    currentEnergyScore: intValue(input.currentEnergyScore),
    potentialEnergyRating: text(input.potentialEnergyRating),
    potentialEnergyScore: intValue(input.potentialEnergyScore),
    lodgementDate: text(input.lodgementDate),
    inspectionDate: text(input.inspectionDate),
    validUntil: text(input.validUntil),
    certificateImageUrl: text(input.certificateImageUrl),
    certificatePdfUrl: text(input.certificatePdfUrl),
    rawApiResponse: { source: 'MANUAL_ENTRY', capturedAt: new Date().toISOString() },
  }, source);
}
