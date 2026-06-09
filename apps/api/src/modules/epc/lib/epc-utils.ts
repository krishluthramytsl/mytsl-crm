import type { EpcSource, EpcStatus } from './epc-types';

// ─── Date utils ───────────────────────────────────────────────────────────────

export function parseDate(value?: string | Date | null): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function addYears(date: Date, years: number): Date {
  const next = new Date(date);
  next.setFullYear(next.getFullYear() + years);
  return next;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function startOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function isPastDate(value?: string | Date | null): boolean {
  const date = parseDate(value);
  if (!date) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return startOfDay(date) < today;
}

export function calculateValidUntil(
  lodgementDate?: string | Date | null,
  validUntil?: string | Date | null
): Date | null {
  const explicit = parseDate(validUntil);
  if (explicit) return explicit;
  const lodged = parseDate(lodgementDate);
  return lodged ? addYears(lodged, 10) : null;
}

export function getExpiryAlertWindow(days = 30): { from: Date; to: Date } {
  const from = startOfDay(new Date());
  const to = addDays(from, days);
  to.setHours(23, 59, 59, 999);
  return { from, to };
}

export function daysUntil(value?: string | Date | null): number | null {
  const date = parseDate(value);
  if (!date) return null;
  const today = startOfDay(new Date());
  return Math.ceil((startOfDay(date).getTime() - today.getTime()) / 86_400_000);
}

// ─── Status utils ─────────────────────────────────────────────────────────────

export function getEpcStatus(input: {
  validUntil?: string | Date | null;
  source?: EpcSource;
  resultCount?: number;
  error?: boolean;
}): EpcStatus {
  if (input.error) return 'API_ERROR';
  if (input.resultCount === 0) return 'NOT_FOUND';
  if (isPastDate(input.validUntil)) return 'EXPIRED';
  if (input.source === 'MANUAL') return 'MANUAL_ENTRY';
  if (parseDate(input.validUntil)) return 'VALID';
  return 'FOUND';
}

export function isRenewalStatus(value: string): boolean {
  return ['NOT_STARTED', 'CONTACTED', 'RENEWAL_REQUESTED', 'IN_PROGRESS', 'COMPLETED'].includes(value);
}

export function getStatusLabel(status?: string | null): string {
  switch (status) {
    case 'VALID': return 'Valid';
    case 'EXPIRED': return 'Expired';
    case 'MANUAL_ENTRY': return 'Manual';
    case 'MULTIPLE_MATCHES': return 'Multiple matches';
    case 'NOT_FOUND': return 'Not found';
    case 'API_ERROR': return 'API error';
    case 'FOUND': return 'API found';
    default: return 'Unknown';
  }
}
