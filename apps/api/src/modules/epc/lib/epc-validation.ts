import { z } from 'zod';
import { EPC_RATINGS } from './epc-types';

export function normalizePostcode(postcode: string): string {
  const compact = postcode.toUpperCase().replace(/\s+/g, '').trim();
  if (compact.length <= 3) return compact;
  return `${compact.slice(0, -3)} ${compact.slice(-3)}`;
}

const optionalText = z.string().trim().optional().transform((v) => v || undefined);
const requiredText = z.string().trim().min(1, 'Required');
const dateString = z.string().trim().optional()
  .transform((v) => v || undefined)
  .refine((v) => !v || !Number.isNaN(new Date(v).getTime()), 'Use a valid date');
const optionalNumberString = z.string().trim().optional()
  .transform((v) => v || undefined)
  .refine((v) => !v || Number.isFinite(Number(v)), 'Use a valid number');
const positiveNumberString = optionalNumberString.refine((v) => !v || Number(v) > 0, 'Must be greater than zero');
const optionalScoreString = optionalNumberString.refine((v) => {
  if (!v) return true;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= 100;
}, 'Score must be 0–100');
const ratingSchema = z.enum(EPC_RATINGS);
const optionalRating = z.union([ratingSchema, z.literal('')]).optional().transform((v) => v || undefined);

export const epcSearchSchema = z.object({
  postcode: z.string().trim().min(1, 'Postcode is required').transform(normalizePostcode),
  houseNumber: optionalText,
  address: optionalText,
});

export const manualEpcSchema = z.object({
  address: requiredText,
  address1: optionalText,
  address2: optionalText,
  address3: optionalText,
  town: optionalText,
  county: optionalText,
  postcode: z.string().trim().min(1, 'Postcode is required').transform(normalizePostcode),
  uprn: optionalText,
  propertyType: optionalText,
  builtForm: optionalText,
  totalFloorArea: positiveNumberString,
  currentEnergyRating: ratingSchema,
  currentEnergyScore: optionalScoreString,
  potentialEnergyRating: optionalRating,
  potentialEnergyScore: optionalScoreString,
  lodgementDate: dateString,
  inspectionDate: dateString,
  validUntil: dateString,
  certificateNumber: optionalText,
  certificateUrl: optionalText,
  certificateImageUrl: optionalText,
  certificatePdfUrl: optionalText,
});

export const epcCertificateInputSchema = z.object({
  address: requiredText,
  postcode: optionalText,
  lmkKey: optionalText,
  certificateNumber: optionalText,
  currentEnergyRating: optionalText,
}).passthrough();
