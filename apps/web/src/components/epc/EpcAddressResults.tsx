'use client';

import { Building2, Loader2 } from 'lucide-react';
import { EpcAddressCard } from '@/components/epc/EpcAddressCard';

type EpcRecord = Parameters<typeof EpcAddressCard>[0]['record'];

function recordKey(r: EpcRecord) {
  return r.lmkKey ?? r.certificateNumber ?? r.address ?? 'epc';
}

export function EpcAddressResults({
  results, selected, loading, error, hasSearched, onSelect, emptyTitle, emptyDescription,
}: {
  results: EpcRecord[];
  selected: EpcRecord | null;
  loading: boolean;
  error: string | null;
  hasSearched: boolean;
  onSelect: (r: EpcRecord) => void;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-lg border bg-white py-16 text-sm text-muted-foreground gap-2">
        <Loader2 className="h-4 w-4 animate-spin" />Loading addresses...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
    );
  }

  if (!hasSearched) {
    return (
      <EmptyState
        title="Search for a postcode"
        description="Matching EPC certificates will appear here as selectable address cards."
      />
    );
  }

  if (results.length === 0) {
    return (
      <EmptyState
        title={emptyTitle ?? 'No official EPC addresses found'}
        description={emptyDescription ?? 'Only addresses returned by the official EPC register are shown for this postcode.'}
      />
    );
  }

  return (
    <div className="space-y-3">
      {results.map((r) => (
        <EpcAddressCard
          key={recordKey(r)}
          record={r}
          selected={recordKey(r) === (selected ? recordKey(selected) : null)}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border bg-white py-16 text-center px-6">
      <Building2 className="h-10 w-10 text-slate-300 mb-3" />
      <p className="font-medium text-slate-700">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground max-w-sm">{description}</p>
    </div>
  );
}
