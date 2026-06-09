import type { Lead, LeadTemperature, VerificationStatus } from './lead-types';

export function classifyLead(score: number): LeadTemperature {
  if (score >= 82) return 'Hot Lead';
  if (score >= 62) return 'Warm Lead';
  return 'Cold Lead';
}

export function classifyVerification(lead: Pick<Lead, 'emailAddress' | 'phoneNumber' | 'websiteUrl' | 'googleRating'>): VerificationStatus {
  const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.emailAddress);
  const hasPhone = lead.phoneNumber.replace(/\D/g, '').length >= 8;
  const hasWebsite = lead.websiteUrl.startsWith('https://');
  if ((hasEmail || hasPhone) && hasWebsite && lead.googleRating >= 3.5) return 'Verified';
  if (hasEmail || hasPhone || hasWebsite) return 'Needs Review';
  return 'Rejected';
}

export function scoreLead(input: {
  googleRating: number;
  reviewsCount: number;
  hasWebsite: boolean;
  hasLinkedIn: boolean;
  hasSocial: boolean;
  hasEmail: boolean;
  hasPhone: boolean;
  revenueSignal: number;
}): number {
  const rating = Math.min(18, input.googleRating * 3.6);
  const reviews = Math.min(16, Math.log10(input.reviewsCount + 1) * 8);
  const presence = [input.hasWebsite, input.hasLinkedIn, input.hasSocial].filter(Boolean).length * 9;
  const contact = [input.hasEmail, input.hasPhone].filter(Boolean).length * 12;
  const revenue = Math.min(15, input.revenueSignal);
  return Math.round(Math.min(99, rating + reviews + presence + contact + revenue + 5));
}
