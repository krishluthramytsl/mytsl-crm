'use client';

import { useState } from 'react';
import { useEpcRecords } from '@/hooks/useEpc';
import { cn } from '@/lib/utils';
import { CheckSquare, Clock, AlertTriangle, Calendar, Search, Filter } from 'lucide-react';

function getRenewalStatus(validUntil: string | null) {
  if (!validUntil) return null;
  const now = Date.now();
  const expiry = new Date(validUntil).getTime();
  const diff = expiry - now;
  const days = Math.ceil(diff / 86_400_000);
  if (days < 0) return { label: 'Expired', days, color: 'text-red-500', bg: 'bg-red-50 border-red-200', icon: AlertTriangle };
  if (days <= 90) return { label: `Expires in ${days}d`, days, color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200', icon: Clock };
  return { label: `Valid — ${days}d left`, days, color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200', icon: CheckSquare };
}

function formatDate(s: string | null) {
  if (!s) return '—';
  return new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

type FilterType = 'all' | 'expired' | 'expiring' | 'valid';

export default function EpcTasksPage() {
  const [filter, setFilter] = useState<FilterType>('all');
  const [search, setSearch] = useState('');

  const { data, isLoading } = useEpcRecords({ pageSize: 200 });
  const records: any[] = data?.records ?? [];

  const filtered = records.filter((r) => {
    const status = getRenewalStatus(r.validUntil);
    const matchesFilter =
      filter === 'all' ||
      (filter === 'expired' && status && status.days < 0) ||
      (filter === 'expiring' && status && status.days >= 0 && status.days <= 90) ||
      (filter === 'valid' && status && status.days > 90);
    const q = search.toLowerCase();
    const matchesSearch = !q || r.address?.toLowerCase().includes(q) || r.postcode?.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  const expired = records.filter((r) => { const s = getRenewalStatus(r.validUntil); return s && s.days < 0; }).length;
  const expiring = records.filter((r) => { const s = getRenewalStatus(r.validUntil); return s && s.days >= 0 && s.days <= 90; }).length;

  const filters: { key: FilterType; label: string; count?: number }[] = [
    { key: 'all', label: 'All records', count: records.length },
    { key: 'expired', label: 'Expired', count: expired },
    { key: 'expiring', label: 'Expiring soon', count: expiring },
    { key: 'valid', label: 'Valid', count: records.length - expired - expiring },
  ];

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-foreground">EPC Renewal Tasks</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Track certificates expiring or due for renewal.</p>
      </div>

      {/* Filter chips */}
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              'px-3 py-1.5 rounded-full text-xs font-medium border transition-colors',
              filter === f.key
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-card text-muted-foreground border-border hover:bg-muted/50'
            )}
          >
            {f.label}{f.count !== undefined ? ` (${f.count})` : ''}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by address or postcode…"
          className="w-full pl-9 pr-4 py-2 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin h-6 w-6 rounded-full border-2 border-primary border-t-transparent" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Calendar className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No records match this filter.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((r) => {
            const status = getRenewalStatus(r.validUntil);
            const Icon = status?.icon ?? CheckSquare;
            return (
              <div key={r.id} className={cn('flex items-center gap-4 p-4 rounded-xl border bg-card', status?.bg)}>
                <Icon className={cn('h-5 w-5 flex-shrink-0', status?.color ?? 'text-muted-foreground')} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{r.address ?? 'Unknown address'}</p>
                  <p className="text-xs text-muted-foreground">{r.postcode} · Rating: {r.currentRating ?? '—'} · Valid until: {formatDate(r.validUntil)}</p>
                </div>
                <span className={cn('text-xs font-medium whitespace-nowrap', status?.color ?? 'text-muted-foreground')}>
                  {status?.label ?? 'No expiry'}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
