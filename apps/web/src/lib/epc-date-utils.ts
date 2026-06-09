export function parseDate(value?: string | Date | null): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDate(value?: string | Date | null): string {
  const date = parseDate(value);
  if (!date) return 'Not recorded';
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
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
