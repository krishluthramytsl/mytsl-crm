export type LeadTemperature = 'Hot Lead' | 'Warm Lead' | 'Cold Lead';
export type VerificationStatus = 'Verified' | 'Needs Review' | 'Rejected';

export type Lead = {
  id: string;
  companyName: string;
  contactPersonName: string;
  emailAddress: string;
  phoneNumber: string;
  whatsappNumber: string;
  websiteUrl: string;
  linkedInUrl: string;
  socialUrl: string;
  googleMapsUrl: string;
  businessCategory: string;
  companySize: string;
  city: string;
  state: string;
  country: string;
  postcode: string;
  location: string;
  distanceKm?: number;
  distanceMiles?: number;
  googleRating: number;
  reviewsCount: number;
  revenueEstimate: string;
  leadSource: string;
  aiLeadScore: number;
  leadTemperature: LeadTemperature;
  verificationStatus: VerificationStatus;
  confidenceScore: number;
  lastUpdatedTime: string;
};

export type LeadFilters = {
  country?: string;
  postcode?: string;
  industry?: string;
  revenue?: string;
  employeeSize?: string;
  verifiedEmailsOnly?: boolean;
  verifiedPhoneOnly?: boolean;
  websiteOnly?: boolean;
  socialOnly?: boolean;
  recentlyActiveOnly?: boolean;
};

export type GenerateLeadRequest = {
  prompt: string;
  country: string;
  postcode: string;
  volume?: number;
  radiusValue?: number;
  radiusUnit?: 'km' | 'miles';
  excludedLeadKeys?: string[];
  pageOffset?: number;
  requireCompleteData?: boolean;
  filters?: LeadFilters;
};

export type GenerateLeadResponse = {
  jobId: string;
  status: 'completed' | 'queued';
  promptIntent: {
    industry: string;
    city: string;
    state: string;
    country: string;
    postcode: string;
    outcode?: string;
    location: string;
    latitude?: number | null;
    longitude?: number | null;
    radiusValue?: number;
    radiusUnit?: 'km' | 'miles';
    audience: 'B2B' | 'B2C';
    keywords: string[];
  };
  generatedAt: string;
  leads: Lead[];
  stats: {
    totalGenerated: number;
    verifiedLeads: number;
    invalidRemoved: number;
    conversionProbability: number;
  };
};
