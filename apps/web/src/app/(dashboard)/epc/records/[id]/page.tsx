'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useEpcRecord, useUpdateEpcRecord, useDeleteEpcRecord } from '@/hooks/useEpc';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  ArrowLeft, ExternalLink, Pencil, Trash2, MapPin,
  CalendarDays, Home, Zap, TrendingUp, FileText,
} from 'lucide-react';

const RATING_COLOR: Record<string, string> = {
  A: 'bg-green-600',
  B: 'bg-green-500',
  C: 'bg-lime-500',
  D: 'bg-yellow-400 text-black',
  E: 'bg-orange-400',
  F: 'bg-orange-600',
  G: 'bg-red-600',
};

const RATING_SCORE: Record<string, number> = { A: 92, B: 81, C: 69, D: 55, E: 39, F: 21, G: 5 };

function RatingBar({ rating, label }: { rating?: string | null; label: string }) {
  if (!rating) return null;
  const r = rating.toUpperCase();
  const color = RATING_COLOR[r] ?? 'bg-muted';
  const score = RATING_SCORE[r] ?? 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-muted-foreground w-28 flex-shrink-0">{label}</span>
      <div className="flex-1 bg-muted rounded-full h-5 overflow-hidden">
        <div
          className={`h-full rounded-full flex items-center justify-end pr-2 transition-all ${color}`}
          style={{ width: `${Math.max(score, 8)}%` }}
        >
          <span className="text-xs font-bold text-white leading-none">{r}</span>
        </div>
      </div>
      <span className="text-xs font-semibold w-6 text-right">{r}</span>
    </div>
  );
}

function StatusBadge({ status }: { status?: string | null }) {
  const map: Record<string, { label: string; cls: string }> = {
    VALID:        { label: 'Valid',        cls: 'text-green-700 border-green-200 bg-green-50' },
    EXPIRED:      { label: 'Expired',      cls: 'text-red-700 border-red-200 bg-red-50' },
    FOUND:        { label: 'Found',        cls: 'text-blue-700 border-blue-200 bg-blue-50' },
    MANUAL_ENTRY: { label: 'Manual Entry', cls: 'text-purple-700 border-purple-200 bg-purple-50' },
  };
  const s = map[status ?? ''] ?? { label: status ?? '—', cls: 'text-muted-foreground border-border' };
  return <Badge variant="outline" className={`text-xs ${s.cls}`}>{s.label}</Badge>;
}

export default function EpcRecordDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: record, isLoading } = useEpcRecord(id);
  const updateRecord = useUpdateEpcRecord(id);
  const deleteRecord = useDeleteEpcRecord();

  const [showEdit, setShowEdit] = useState(false);
  const [notes, setNotes] = useState('');

  function openEdit() {
    setNotes(record?.notes ?? '');
    setShowEdit(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    try {
      await updateRecord.mutateAsync({ notes });
      toast.success('Record updated.');
      setShowEdit(false);
    } catch {
      toast.error('Failed to update record.');
    }
  }

  async function handleDelete() {
    if (!confirm('Delete this EPC record? This cannot be undone.')) return;
    try {
      await deleteRecord.mutateAsync(id);
      toast.success('Record deleted.');
      router.push('/epc/records');
    } catch {
      toast.error('Failed to delete record.');
    }
  }

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading…</div>;
  if (!record) return (
    <div className="p-8 text-center space-y-3">
      <p className="text-muted-foreground">EPC record not found</p>
      <Button variant="outline" onClick={() => router.push('/epc/records')}>Back to records</Button>
    </div>
  );

  const fmt = (d?: string | null) =>
    d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

  return (
    <div className="space-y-5 max-w-2xl">
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => router.push('/epc/records')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to records
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={openEdit}>
            <Pencil className="h-3.5 w-3.5 mr-1.5" /> Edit notes
          </Button>
          {record.certificateUrl && (
            <a
              href={record.certificateUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium border border-input bg-background hover:bg-accent rounded-md px-3 py-1.5 transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" /> View certificate
            </a>
          )}
          <Button
            variant="outline"
            size="sm"
            className="text-destructive border-destructive/30 hover:bg-destructive/5"
            onClick={handleDelete}
          >
            <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete
          </Button>
        </div>
      </div>

      {/* Header card */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-5">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
            <Home className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-foreground">{record.address ?? 'Unknown address'}</h1>
            <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
              <MapPin className="h-3.5 w-3.5" /> {record.postcode}
            </p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <StatusBadge status={record.status} />
              {record.propertyType && (
                <Badge variant="outline" className="text-xs text-muted-foreground">{record.propertyType}</Badge>
              )}
              {record.tenure && (
                <Badge variant="outline" className="text-xs text-muted-foreground capitalize">{record.tenure}</Badge>
              )}
            </div>
          </div>
        </div>

        {/* Energy rating bars */}
        <div className="pt-4 border-t border-border space-y-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5" /> Energy Performance Rating
          </p>
          <RatingBar rating={record.currentEnergyRating}   label="Current rating" />
          <RatingBar rating={record.potentialEnergyRating} label="Potential rating" />
        </div>

        {/* Meta grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-border">
          {[
            { icon: <CalendarDays className="h-3 w-3" />, label: 'Assessment date', value: fmt(record.inspectionDate) },
            { icon: <CalendarDays className="h-3 w-3" />, label: 'Valid until',      value: fmt(record.validUntil) },
            { icon: <TrendingUp className="h-3 w-3" />,   label: 'Energy score',    value: record.currentEnergyEfficiency ? `${record.currentEnergyEfficiency} / 100` : '—' },
            { icon: <Home className="h-3 w-3" />,         label: 'Floor area',      value: record.totalFloorArea ? `${record.totalFloorArea} m²` : '—' },
            { icon: <Home className="h-3 w-3" />,         label: 'Built form',      value: record.builtForm ?? '—' },
            { icon: <FileText className="h-3 w-3" />,     label: 'Saved by',        value: record.createdBy?.name ?? '—' },
          ].map(({ icon, label, value }) => (
            <div key={label}>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">{icon} {label}</p>
              <p className="text-sm font-medium text-foreground">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Recommendations */}
      {record.recommendations && (record.recommendations as any[]).length > 0 && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border">
            <p className="text-sm font-semibold text-foreground">Improvement Recommendations</p>
          </div>
          <div className="divide-y divide-border">
            {(record.recommendations as any[]).map((rec: any, i: number) => (
              <div key={i} className="px-5 py-3.5 flex items-start gap-3">
                <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0 mt-0.5">
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">{rec.improvement ?? rec.description ?? rec}</p>
                  {rec.indicativeCostRange && (
                    <p className="text-xs text-muted-foreground mt-0.5">Est. cost: {rec.indicativeCostRange}</p>
                  )}
                  {rec.typicalSaving && (
                    <p className="text-xs text-green-600 mt-0.5">Typical saving: {rec.typicalSaving}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Notes */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <p className="text-sm font-semibold text-foreground">Notes</p>
          <Button size="sm" variant="outline" onClick={openEdit}>
            <Pencil className="h-3.5 w-3.5 mr-1.5" /> Edit
          </Button>
        </div>
        {record.notes ? (
          <p className="px-5 py-4 text-sm text-muted-foreground whitespace-pre-line">{record.notes}</p>
        ) : (
          <p className="px-5 py-6 text-sm text-muted-foreground text-center">
            No notes yet —{' '}
            <button onClick={openEdit} className="text-primary hover:underline">add one</button>
          </p>
        )}
      </div>

      {/* Edit notes dialog */}
      <Dialog open={showEdit} onOpenChange={o => !o && setShowEdit(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Edit Notes</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={5}
                placeholder="Internal notes about this property or certificate…"
              />
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <Button type="button" variant="outline" onClick={() => setShowEdit(false)}>Cancel</Button>
              <Button type="submit" disabled={updateRecord.isPending}>
                {updateRecord.isPending ? 'Saving…' : 'Save notes'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
