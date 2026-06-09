'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Search, Trash2, ExternalLink, Plus, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { useEpcRecords, useDeleteEpcRecord } from '@/hooks/useEpc';

const RATING_COLORS: Record<string, string> = {
  A: 'bg-green-600', B: 'bg-green-500', C: 'bg-lime-500',
  D: 'bg-yellow-400 text-black', E: 'bg-orange-400', F: 'bg-orange-600', G: 'bg-red-600',
};

function RatingBadge({ rating }: { rating?: string | null }) {
  if (!rating) return <span className="text-muted-foreground">—</span>;
  const color = RATING_COLORS[rating.toUpperCase()] ?? 'bg-muted';
  return (
    <span className={`inline-flex items-center justify-center w-7 h-7 rounded font-bold text-white text-xs ${color}`}>
      {rating.toUpperCase()}
    </span>
  );
}

function StatusBadge({ status }: { status?: string | null }) {
  const map: Record<string, { label: string; class: string }> = {
    VALID: { label: 'Valid', class: 'bg-green-500/10 text-green-400 border-green-500/20' },
    EXPIRED: { label: 'Expired', class: 'bg-red-500/10 text-red-400 border-red-500/20' },
    FOUND: { label: 'Found', class: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
    MANUAL_ENTRY: { label: 'Manual', class: 'bg-purple-500/10 text-purple-400 border-purple-500/20' },
  };
  const s = map[status ?? ''] ?? { label: status ?? '—', class: 'bg-muted text-muted-foreground border-border' };
  return <span className={`text-xs px-2 py-0.5 rounded-full border ${s.class}`}>{s.label}</span>;
}

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'VALID', label: 'Valid' },
  { value: 'EXPIRED', label: 'Expired' },
  { value: 'expiring', label: 'Expiring soon' },
  { value: 'manual', label: 'Manual' },
];

export default function EpcRecordsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data, isLoading } = useEpcRecords({ search: search || undefined, status, page, take: 12 });
  const deleteRecord = useDeleteEpcRecord();

  const records = data?.records ?? [];
  const pagination = data?.pagination;

  async function handleDelete(id: string) {
    try {
      await deleteRecord.mutateAsync(id);
      toast.success('Record deleted.');
      setDeleteId(null);
    } catch {
      toast.error('Failed to delete record.');
    }
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Saved EPC Records</h1>
          <p className="text-muted-foreground text-sm mt-1">Browse, search and manage saved Energy Performance Certificates.</p>
        </div>
        <Link
          href="/epc"
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />Find / Add EPC
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            className="pl-9 pr-4 py-2 bg-background border border-border rounded-md text-sm w-64 focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="Search address, postcode…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <div className="flex gap-1">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => { setStatus(f.value); setPage(1); }}
              className={`px-3 py-1.5 rounded-md text-sm transition-colors ${
                status === f.value
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border hover:bg-muted text-muted-foreground'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Records table */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-16 bg-muted/40 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : records.length === 0 ? (
        <div className="bg-card border border-border rounded-lg p-12 text-center text-muted-foreground">
          <AlertTriangle className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No records found</p>
          <p className="text-sm mt-1">
            <Link href="/epc" className="text-primary hover:underline">Search for an EPC</Link> to save records here.
          </p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Rating</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Address</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Valid Until</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Type</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Saved By</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {records.map((record: any) => (
                <tr key={record.id} className="hover:bg-muted/20 transition-colors cursor-pointer" onClick={() => window.location.href = `/epc/records/${record.id}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <RatingBadge rating={record.currentEnergyRating} />
                      {record.potentialEnergyRating && record.potentialEnergyRating !== record.currentEnergyRating && (
                        <span className="text-xs text-muted-foreground">→ {record.potentialEnergyRating}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{record.address ?? '—'}</p>
                    <p className="text-xs text-muted-foreground">{record.postcode}</p>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={record.status} /></td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {record.validUntil
                      ? new Date(record.validUntil).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                      : '—'}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{record.propertyType ?? '—'}</td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{record.createdBy?.name ?? '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 justify-end">
                      {record.certificateUrl && (
                        <a href={record.certificateUrl} target="_blank" rel="noopener noreferrer"
                          className="p-1.5 hover:bg-muted rounded-md text-muted-foreground hover:text-foreground">
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                      {deleteId === record.id ? (
                        <div className="flex items-center gap-1">
                          <button onClick={() => handleDelete(record.id)}
                            className="text-xs px-2 py-1 bg-red-500 text-white rounded">Confirm</button>
                          <button onClick={() => setDeleteId(null)}
                            className="text-xs px-2 py-1 border border-border rounded">Cancel</button>
                        </div>
                      ) : (
                        <button onClick={() => setDeleteId(record.id)}
                          className="p-1.5 hover:bg-muted rounded-md text-muted-foreground hover:text-red-400">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.pageCount > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{pagination.total} records</span>
          <div className="flex gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}
              className="px-3 py-1.5 border border-border rounded-md disabled:opacity-40 hover:bg-muted">
              Previous
            </button>
            <span className="px-3 py-1.5">Page {page} of {pagination.pageCount}</span>
            <button onClick={() => setPage((p) => Math.min(pagination.pageCount, p + 1))} disabled={page >= pagination.pageCount}
              className="px-3 py-1.5 border border-border rounded-md disabled:opacity-40 hover:bg-muted">
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
