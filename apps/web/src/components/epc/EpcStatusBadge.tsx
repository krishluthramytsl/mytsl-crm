'use client';

import { getStatusLabel } from '@/lib/epc-date-utils';

const variantClasses: Record<string, string> = {
  success: 'bg-green-500/10 text-green-700 border-green-500/20',
  destructive: 'bg-red-500/10 text-red-600 border-red-500/20',
  warning: 'bg-amber-500/10 text-amber-700 border-amber-500/20',
  neutral: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function EpcStatusBadge({ status, source }: { status?: string | null; source?: string | null }) {
  let variant = 'neutral';

  if (status === 'VALID') variant = 'success';
  else if (status === 'EXPIRED' || status === 'API_ERROR') variant = 'destructive';
  else if (status === 'MANUAL_ENTRY' || source === 'MANUAL') variant = 'warning';

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${variantClasses[variant]}`}>
      {status === 'MANUAL_ENTRY' || source === 'MANUAL' ? 'Manual' : getStatusLabel(status)}
    </span>
  );
}
