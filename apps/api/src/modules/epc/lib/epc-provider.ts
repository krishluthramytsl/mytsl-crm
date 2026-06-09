import https from 'node:https';
import type { EpcCertificateDetail, EpcProvider, EpcSearchInput, EpcSearchResult } from './epc-types';
import { mapProviderRecord, normalizePostcode } from './epc-mapper';

// ─── Mock provider ────────────────────────────────────────────────────────────

const mockEpcRecords: EpcSearchResult[] = [
  {
    postcode: 'NW9 0XE', address: '14 Edgware Road, London, NW9 0XE', address1: '14 Edgware Road',
    address2: '', address3: '', town: 'London', county: 'Greater London', uprn: '100023451001',
    lmkKey: 'MOCK-NW9-14-FLAT', certificateNumber: '9000-2014-0001-2023-0001',
    certificateUrl: 'https://find-energy-certificate.service.gov.uk/energy-certificate/MOCK-NW9-14-FLAT',
    propertyType: 'Flat', builtForm: 'Top-floor flat', totalFloorArea: 55,
    currentEnergyRating: 'D', currentEnergyScore: 61, potentialEnergyRating: 'B', potentialEnergyScore: 80,
    lodgementDate: '2021-06-10', inspectionDate: '2021-06-07', validUntil: '2031-06-10',
    certificateImageUrl: '', certificatePdfUrl: 'https://find-energy-certificate.service.gov.uk/energy-certificate/MOCK-NW9-14-FLAT.pdf',
    source: 'EPC_API', status: 'VALID', matchConfidence: 0.92, rawApiResponse: { provider: 'mock' },
  },
  {
    postcode: 'NW9 0XE', address: '16 Edgware Road, London, NW9 0XE', address1: '16 Edgware Road',
    address2: '', address3: '', town: 'London', county: 'Greater London', uprn: '100023451002',
    lmkKey: 'MOCK-NW9-16-HOUSE', certificateNumber: '9000-2016-0002-2020-0001',
    certificateUrl: 'https://find-energy-certificate.service.gov.uk/energy-certificate/MOCK-NW9-16-HOUSE',
    propertyType: 'House', builtForm: 'Semi-detached', totalFloorArea: 112,
    currentEnergyRating: 'E', currentEnergyScore: 48, potentialEnergyRating: 'C', potentialEnergyScore: 75,
    lodgementDate: '2013-03-22', inspectionDate: '2013-03-20', validUntil: '2023-03-22',
    certificateImageUrl: '', certificatePdfUrl: 'https://find-energy-certificate.service.gov.uk/energy-certificate/MOCK-NW9-16-HOUSE.pdf',
    source: 'EPC_API', status: 'EXPIRED', matchConfidence: 0.88, rawApiResponse: { provider: 'mock' },
  },
  {
    postcode: 'HA1 1AA', address: 'Flat 2, 25 Station Road, Harrow, HA1 1AA', address1: 'Flat 2, 25 Station Road',
    address2: '', address3: '', town: 'Harrow', county: 'Greater London', uprn: '100021313001',
    lmkKey: 'MOCK-HA1-25-FLAT2', certificateNumber: '9000-1025-0002-1022-0000',
    certificateUrl: 'https://find-energy-certificate.service.gov.uk/energy-certificate/MOCK-HA1-25-FLAT2',
    propertyType: 'Flat', builtForm: 'Mid-floor flat', totalFloorArea: 62,
    currentEnergyRating: 'C', currentEnergyScore: 72, potentialEnergyRating: 'B', potentialEnergyScore: 84,
    lodgementDate: '2022-01-12', inspectionDate: '2022-01-08', validUntil: '2032-01-12',
    certificateImageUrl: '', certificatePdfUrl: 'https://find-energy-certificate.service.gov.uk/energy-certificate/MOCK-HA1-25-FLAT2.pdf',
    source: 'EPC_API', status: 'VALID', matchConfidence: 0.95, rawApiResponse: { provider: 'mock' },
  },
  {
    postcode: 'HA1 1AA', address: '25 Station Road, Harrow, HA1 1AA', address1: '25 Station Road',
    address2: '', address3: '', town: 'Harrow', county: 'Greater London', uprn: '100021313002',
    lmkKey: 'MOCK-HA1-25-HOUSE', certificateNumber: '9000-1025-0025-1022-0000',
    certificateUrl: 'https://find-energy-certificate.service.gov.uk/energy-certificate/MOCK-HA1-25-HOUSE',
    propertyType: 'House', builtForm: 'Mid-terrace', totalFloorArea: 88,
    currentEnergyRating: 'D', currentEnergyScore: 64, potentialEnergyRating: 'B', potentialEnergyScore: 82,
    lodgementDate: '2011-08-03', inspectionDate: '2011-07-29', validUntil: '2021-08-03',
    certificateImageUrl: '', certificatePdfUrl: 'https://find-energy-certificate.service.gov.uk/energy-certificate/MOCK-HA1-25-HOUSE.pdf',
    source: 'EPC_API', status: 'EXPIRED', matchConfidence: 0.93, rawApiResponse: { provider: 'mock' },
  },
  {
    postcode: 'HA1 1AA', address: '27 Station Road, Harrow, HA1 1AA', address1: '27 Station Road',
    address2: '', address3: '', town: 'Harrow', county: 'Greater London', uprn: '100021313003',
    lmkKey: 'MOCK-HA1-27-TERRACE', certificateNumber: '9000-1027-0027-1024-0000',
    certificateUrl: 'https://find-energy-certificate.service.gov.uk/energy-certificate/MOCK-HA1-27-TERRACE',
    propertyType: 'House', builtForm: 'End-terrace', totalFloorArea: 94,
    currentEnergyRating: 'B', currentEnergyScore: 83, potentialEnergyRating: 'A', potentialEnergyScore: 94,
    lodgementDate: '2024-04-18', inspectionDate: '2024-04-15', validUntil: '2034-04-18',
    certificateImageUrl: '', certificatePdfUrl: 'https://find-energy-certificate.service.gov.uk/energy-certificate/MOCK-HA1-27-TERRACE.pdf',
    source: 'EPC_API', status: 'VALID', matchConfidence: 0.87, rawApiResponse: { provider: 'mock' },
  },
];

export class MockEpcProvider implements EpcProvider {
  async searchByPostcode(input: EpcSearchInput): Promise<EpcSearchResult[]> {
    const postcode = normalizePostcode(input.postcode);
    const query = [input.houseNumber, input.address].filter(Boolean).join(' ');
    return mockEpcRecords
      .filter((r) => normalizePostcode(r.postcode ?? '') === postcode)
      .map((r) => ({
        ...r,
        matchConfidence: query && r.address?.toLowerCase().includes(query.toLowerCase()) ? 0.99 : (r.matchConfidence ?? 0.7),
      }))
      .sort((a, b) => (b.matchConfidence ?? 0) - (a.matchConfidence ?? 0));
  }

  async getCertificateById(id: string): Promise<EpcCertificateDetail | null> {
    return mockEpcRecords.find((r) => r.lmkKey === id || r.certificateNumber === id) ?? null;
  }
}

// ─── OpenData provider ────────────────────────────────────────────────────────

type ProviderConfig = { baseUrl: string; apiKey?: string; username?: string; password?: string };

function buildAuthHeader(config: ProviderConfig): string | null {
  if (config.username && config.password) return `Basic ${Buffer.from(`${config.username}:${config.password}`).toString('base64')}`;
  if (config.apiKey) return `Bearer ${config.apiKey}`;
  return null;
}

function getRows(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) return payload as Record<string, unknown>[];
  if (payload && typeof payload === 'object') {
    const data = payload as Record<string, unknown>;
    for (const key of ['data', 'rows', 'results']) {
      if (Array.isArray(data[key])) return data[key] as Record<string, unknown>[];
    }
  }
  return [];
}

async function fetchJson(endpoint: URL, headers: Record<string, string>): Promise<{ ok: boolean; status: number; payload: unknown }> {
  try {
    const response = await fetch(endpoint.toString(), { headers, cache: 'no-store' });
    return { ok: response.ok, status: response.status, payload: await response.json().catch(() => null) };
  } catch (error) {
    if (process.env['NODE_ENV'] === 'production') throw error;
    return new Promise((resolve, reject) => {
      https.get(endpoint, { rejectUnauthorized: false, headers }, (res) => {
        res.setEncoding('utf8');
        let body = '';
        res.on('data', (chunk) => { body += chunk; });
        res.on('end', () => {
          const status = res.statusCode ?? 0;
          let payload: unknown = null;
          try { payload = JSON.parse(body); } catch { /* empty */ }
          resolve({ ok: status >= 200 && status < 300, status, payload });
        });
      }).on('error', reject);
    });
  }
}

export class OpenDataEpcProvider implements EpcProvider {
  constructor(private readonly config: ProviderConfig) {}

  async searchByPostcode(input: EpcSearchInput): Promise<EpcSearchResult[]> {
    if (!this.config.baseUrl) throw new Error('EPC_API_BASE_URL is required when mock provider is disabled.');
    const endpoint = new URL(this.config.baseUrl);
    endpoint.searchParams.set('postcode', input.postcode);
    endpoint.searchParams.set('size', '100');
    const authHeader = buildAuthHeader(this.config);
    const response = await fetchJson(endpoint, { Accept: 'application/json', ...(authHeader ? { Authorization: authHeader } : {}) });
    if (response.status === 404) return [];
    if (!response.ok) throw new Error(`EPC provider returned ${response.status}`);
    return getRows(response.payload).map(mapProviderRecord);
  }

  async getCertificateById(id: string): Promise<EpcCertificateDetail | null> {
    if (!this.config.baseUrl) throw new Error('EPC_API_BASE_URL is required when mock provider is disabled.');
    const endpoint = new URL(this.config.baseUrl);
    endpoint.searchParams.set('lmk-key', id);
    const authHeader = buildAuthHeader(this.config);
    const response = await fetchJson(endpoint, { Accept: 'application/json', ...(authHeader ? { Authorization: authHeader } : {}) });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`EPC provider returned ${response.status}`);
    const rows = getRows(response.payload);
    return rows.length ? mapProviderRecord(rows[0]) : null;
  }
}

// ─── Factory ──────────────────────────────────────────────────────────────────

export function createEpcProvider(): EpcProvider {
  const useMock = process.env['USE_MOCK_EPC_PROVIDER']?.toLowerCase() !== 'false';
  if (useMock) return new MockEpcProvider();
  return new OpenDataEpcProvider({
    baseUrl: process.env['EPC_API_BASE_URL'] ?? '',
    apiKey: process.env['EPC_API_KEY'],
    username: process.env['EPC_API_USERNAME'],
    password: process.env['EPC_API_PASSWORD'],
  });
}
