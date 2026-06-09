'use client';

import { CalendarDays, Eye, Home, MapPin, Ruler } from 'lucide-react';
import { EpcRatingBadge } from '@/components/epc/EpcRatingBadge';
import { EpcStatusBadge } from '@/components/epc/EpcStatusBadge';
import { formatDate } from '@/lib/epc-date-utils';
import { cn } from '@/lib/utils';

type EpcRecord = {
  address?: string | null;
  postcode?: string | null;
  lmkKey?: string | null;
  certificateNumber?: string | null;
  propertyType?: string | null;
  builtForm?: string | null;
  totalFloorArea?: number | null;
  currentEnergyRating?: string | null;
  currentEnergyScore?: number | null;
  lodgementDate?: string | Date | null;
  validUntil?: string | Date | null;
  status?: string | null;
  source?: string | null;
  matchConfidence?: number | null;
};

export function EpcAddressCard({
  record, selected, onSelect,
}: {
  record: EpcRecord;
  selected?: boolean;
  onSelect: (record: EpcRecord) => void;
}) {
  return (
    <div
      className={cn(
        'rounded-lg border bg-white shadow-sm transition hover:border-slate-300 hover:shadow-md',
        selected && 'border-slate-900 ring-2 ring-slate-900/10'
      )}
    >
      <div className="p-4 pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-slate-500" />
              <h3 className="line-clamp-2 text-base font-semibold leading-snug text-slate-950">
                {record.address}
              </h3>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <EpcStatusBadge status={record.status} source={record.source} />
              {record.matchConfidence ? (
                <span className="text-xs text-muted-foreground">
                  {Math.round(record.matchConfidence * 100)}% match
                </span>
              ) : null}
            </div>
          </div>
          <EpcRatingBadge rating={record.currentEnergyRating} score={record.currentEnergyScore} size="sm" />
        </div>
      </div>
      <div className="px-4 pb-4 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <InfoBox icon={<Home className="h-4 w-4" />} label="Property type" value={record.propertyType ?? 'Not recorded'} />
          <InfoBox icon={<Ruler className="h-4 w-4" />} label="Floor area" value={record.totalFloorArea ? `${record.totalFloorArea} sq m` : 'Not recorded'} />
          <InfoBox icon={<CalendarDays className="h-4 w-4" />} label="Lodged" value={formatDate(record.lodgementDate)} />
          <InfoBox icon={<CalendarDays className="h-4 w-4" />} label="Valid until" value={formatDate(record.validUntil)} />
        </div>
        <button
          onClick={() => onSelect(record)}
          className={cn(
            'w-full flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors',
            selected
              ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              : 'bg-slate-900 text-white hover:bg-slate-800'
          )}
        >
          <Eye className="h-4 w-4" />
          View EPC
        </button>
      </div>
    </div>
  );
}

function InfoBox({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-md border bg-slate-50 px-3 py-2">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">{icon}{label}</div>
      <div className="mt-1 truncate text-sm font-medium text-slate-900">{value}</div>
    </div>
  );
}
