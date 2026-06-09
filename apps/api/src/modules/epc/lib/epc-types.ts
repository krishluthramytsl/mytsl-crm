export const EPC_RATINGS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const;
export type EpcRating = (typeof EPC_RATINGS)[number];
export type EpcSource = 'EPC_API' | 'MANUAL';
export type EpcStatus =
  | 'FOUND'
  | 'VALID'
  | 'EXPIRED'
  | 'NOT_FOUND'
  | 'MULTIPLE_MATCHES'
  | 'MANUAL_ENTRY'
  | 'API_ERROR';

export type EpcSearchInput = {
  postcode: string;
  houseNumber?: string;
  address?: string;
};

export type EpcCertificateDetail = {
  postcode?: string | null;
  address?: string | null;
  address1?: string | null;
  address2?: string | null;
  address3?: string | null;
  town?: string | null;
  county?: string | null;
  uprn?: string | null;
  lmkKey?: string | null;
  certificateNumber?: string | null;
  certificateUrl?: string | null;
  assessorName?: string | null;
  assessorTelephone?: string | null;
  assessorEmail?: string | null;
  accreditationScheme?: string | null;
  accreditationAssessorId?: string | null;
  accreditationTelephone?: string | null;
  accreditationEmail?: string | null;
  assessorDeclaration?: string | null;
  assessmentDate?: string | Date | null;
  certificateDate?: string | Date | null;
  assessmentType?: string | null;
  propertyType?: string | null;
  builtForm?: string | null;
  totalFloorArea?: number | null;
  currentEnergyRating?: EpcRating | string | null;
  currentEnergyScore?: number | null;
  potentialEnergyRating?: EpcRating | string | null;
  potentialEnergyScore?: number | null;
  lodgementDate?: string | Date | null;
  inspectionDate?: string | Date | null;
  validUntil?: string | Date | null;
  certificateImageUrl?: string | null;
  certificatePdfUrl?: string | null;
  source: EpcSource;
  status: EpcStatus;
  matchConfidence?: number | null;
  rawApiResponse?: unknown;
};

export type EpcSearchResult = EpcCertificateDetail;

export interface EpcProvider {
  searchByPostcode(input: EpcSearchInput): Promise<EpcSearchResult[]>;
  getCertificateById(id: string): Promise<EpcCertificateDetail | null>;
}

export const RENEWAL_STATUSES = [
  'NOT_STARTED',
  'CONTACTED',
  'RENEWAL_REQUESTED',
  'IN_PROGRESS',
  'COMPLETED',
] as const;
export type RenewalStatus = (typeof RENEWAL_STATUSES)[number];

export function isRenewalStatus(value: string): value is RenewalStatus {
  return RENEWAL_STATUSES.some((s) => s === value);
}

export function getRenewalStatusLabel(value?: string | null): string {
  switch (value) {
    case 'CONTACTED': return 'Contacted';
    case 'RENEWAL_REQUESTED': return 'Renewal requested';
    case 'IN_PROGRESS': return 'In progress';
    case 'COMPLETED': return 'Completed';
    default: return 'Not started';
  }
}
