'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useDeal, useMoveDealStage, useUpdateDeal, useDeleteDeal } from '@/hooks/useDeals';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatDate, formatRelativeTime, formatCurrency, cn } from '@/lib/utils';
import api from '@/lib/api';
import { ArrowLeft, Building2, User, TrendingUp, Calendar, Pencil, Trash2, ChevronRight, Plus, StickyNote, Loader2, Paperclip } from 'lucide-react';
import { AttachmentsTab } from '@/components/attachments/AttachmentsTab';

const STAGES = [
  { key: 'discovery',   label: 'Discovery',   color: 'bg-indigo-100 text-indigo-700 border-indigo-200' },
  { key: 'proposal',    label: 'Proposal',    color: 'bg-amber-100 text-amber-700 border-amber-200' },
  { key: 'negotiation', label: 'Negotiation', color: 'bg-purple-100 text-purple-700 border-purple-200' },
  { key: 'closed_won',  label: 'Closed Won',  color: 'bg-green-100 text-green-700 border-green-200' },
  { key: 'closed_lost', label: 'Closed Lost', color: 'bg-red-100 text-red-700 border-red-200' },
];

export default function DealDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { data: deal, isLoading } = useDeal(id);
  const moveStage = useMoveDealStage();
  const updateDeal = useUpdateDeal();
  const deleteDeal = useDeleteDeal();

  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<any>(null);
  const [showNote, setShowNote] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!deal || !noteText.trim()) return;
    setSavingNote(true);
    try {
      await api.post('/activities', { leadId: deal.leadId, type: 'note', subject: `Deal note: ${deal.title}`, body: noteText.trim() });
      qc.invalidateQueries({ queryKey: ['deal', id] });
      setNoteText('');
      setShowNote(false);
    } finally { setSavingNote(false); }
  }

  function openEdit() {
    if (!deal) return;
    setEditForm({
      title: deal.title,
      value: String(deal.value ?? 0),
      currency: deal.currency ?? 'INR',
      probability: String(deal.probability ?? 0),
      expectedCloseDate: deal.expectedCloseDate ? deal.expectedCloseDate.slice(0, 10) : '',
    });
    setShowEdit(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await updateDeal.mutateAsync({ id, ...editForm, value: Number(editForm.value), probability: Number(editForm.probability) });
    qc.invalidateQueries({ queryKey: ['deal', id] });
    setShowEdit(false);
  }

  async function handleDelete() {
    if (!confirm('Delete this deal? This cannot be undone.')) return;
    await deleteDeal.mutateAsync(id);
    router.push('/pipeline');
  }

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading…</div>;
  if (!deal) return (
    <div className="p-8 text-center space-y-3">
      <p className="text-muted-foreground">Deal not found</p>
      <Button variant="outline" onClick={() => router.push('/pipeline')}>Back to pipeline</Button>
    </div>
  );

  const stageInfo = STAGES.find(s => s.key === deal.stage);
  const isWon = deal.stage === 'closed_won';
  const isLost = deal.stage === 'closed_lost';
  const isClosed = isWon || isLost;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => router.push('/pipeline')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to pipeline
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={openEdit}>
            <Pencil className="h-3.5 w-3.5 mr-1.5" /> Edit
          </Button>
          <Button variant="outline" size="sm" className="text-destructive border-destructive/30 hover:bg-destructive/5" onClick={handleDelete}>
            <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete
          </Button>
        </div>
      </div>

      {/* Deal header */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-5">
        <div className="flex items-start gap-4">
          <div className={cn('h-12 w-12 rounded-xl flex items-center justify-center flex-shrink-0', isWon ? 'bg-green-100' : isLost ? 'bg-red-100' : 'bg-primary/10')}>
            <TrendingUp className={cn('h-6 w-6', isWon ? 'text-green-600' : isLost ? 'text-red-500' : 'text-primary')} />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-foreground">{deal.title}</h1>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <Badge variant="outline" className={cn('text-xs', stageInfo?.color)}>
                {stageInfo?.label ?? deal.stage}
              </Badge>
              <span className="text-xl font-bold text-foreground">
                {new Intl.NumberFormat('en-IN', { style: 'currency', currency: deal.currency ?? 'INR', maximumFractionDigits: 0 }).format(Number(deal.value ?? 0))}
              </span>
              {deal.probability > 0 && !isClosed && (
                <span className="text-sm text-muted-foreground">{deal.probability}% probability</span>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-border">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Created</p>
            <p className="text-sm font-medium">{formatDate(deal.createdAt)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Last updated</p>
            <p className="text-sm font-medium">{formatRelativeTime(deal.updatedAt)}</p>
          </div>
          {deal.expectedCloseDate && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Expected close</p>
              <p className="text-sm font-medium flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{formatDate(deal.expectedCloseDate)}</p>
            </div>
          )}
        </div>
      </div>

      {/* Stage progression */}
      {!isClosed && (
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm font-semibold text-foreground mb-4">Move stage</p>
          <div className="flex items-center gap-1 flex-wrap">
            {STAGES.filter(s => !['closed_won', 'closed_lost'].includes(s.key)).map((s, i, arr) => (
              <div key={s.key} className="flex items-center gap-1">
                <button
                  onClick={() => moveStage.mutate({ id, stage: s.key })}
                  disabled={moveStage.isPending}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-sm font-medium border transition-all',
                    deal.stage === s.key ? s.color : 'bg-muted/30 text-muted-foreground border-border hover:bg-muted/60'
                  )}
                >
                  {s.label}
                </button>
                {i < arr.length - 1 && <ChevronRight className="h-4 w-4 text-muted-foreground" />}
              </div>
            ))}
            <div className="flex items-center gap-1 ml-2">
              <button
                onClick={() => moveStage.mutate({ id, stage: 'closed_won' })}
                disabled={moveStage.isPending}
                className="px-3 py-1.5 rounded-lg text-sm font-medium border bg-green-50 text-green-700 border-green-200 hover:bg-green-100 transition-all"
              >
                Won ✓
              </button>
              <button
                onClick={() => moveStage.mutate({ id, stage: 'closed_lost' })}
                disabled={moveStage.isPending}
                className="px-3 py-1.5 rounded-lg text-sm font-medium border bg-red-50 text-red-700 border-red-200 hover:bg-red-100 transition-all"
              >
                Lost ✗
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Linked lead */}
      {deal.lead && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border">
            <p className="text-sm font-semibold text-foreground flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" /> Linked Lead
            </p>
          </div>
          <div
            className="flex items-center gap-4 px-5 py-4 hover:bg-muted/30 cursor-pointer transition-colors"
            onClick={() => router.push(`/leads/${deal.lead.id}`)}
          >
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary flex-shrink-0">
              {deal.lead.firstName?.charAt(0)}{deal.lead.lastName?.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">{deal.lead.firstName} {deal.lead.lastName}</p>
              {deal.lead.company && (
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <Building2 className="h-3 w-3" /> {deal.lead.company}
                </p>
              )}
              {deal.lead.email && <p className="text-xs text-muted-foreground">{deal.lead.email}</p>}
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          </div>
        </div>
      )}

      {/* Assigned user */}
      {deal.assignedUser && (
        <div className="rounded-xl border border-border bg-card px-5 py-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Assigned to</p>
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-xs font-semibold text-muted-foreground">
              {deal.assignedUser.name?.charAt(0)}
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">{deal.assignedUser.name}</p>
              <p className="text-xs text-muted-foreground">{deal.assignedUser.email}</p>
            </div>
          </div>
        </div>
      )}

      {/* Deal metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Deal Value',      value: formatCurrency(Number(deal.value ?? 0), deal.currency ?? 'INR'), color: 'text-foreground' },
          { label: 'Weighted Value',  value: formatCurrency(Number(deal.value ?? 0) * (deal.probability ?? 0) / 100, deal.currency ?? 'INR'), color: 'text-primary' },
          { label: 'Probability',     value: `${deal.probability ?? 0}%`, color: deal.probability >= 70 ? 'text-green-600' : deal.probability >= 40 ? 'text-amber-600' : 'text-red-500' },
          { label: 'Days in Stage',   value: Math.floor((Date.now() - new Date(deal.updatedAt).getTime()) / 86400000) + 'd', color: 'text-muted-foreground' },
        ].map(m => (
          <div key={m.label} className="rounded-xl border border-border bg-card p-4 text-center">
            <p className={cn('text-lg font-bold', m.color)}>{m.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{m.label}</p>
          </div>
        ))}
      </div>

      {/* Notes */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <p className="text-sm font-semibold flex items-center gap-2"><StickyNote className="h-4 w-4 text-muted-foreground" />Notes</p>
          <Button size="sm" variant="outline" onClick={() => setShowNote(true)}><Plus className="h-3.5 w-3.5 mr-1" />Add note</Button>
        </div>
        <p className="text-sm text-muted-foreground text-center py-8">Notes are logged as activities on the linked lead. <span className="text-primary cursor-pointer hover:underline" onClick={() => deal.lead && router.push(`/leads/${deal.lead.id}`)}>View lead activities →</span></p>
      </div>

      {/* Attachments */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <p className="text-sm font-semibold flex items-center gap-2">
            <Paperclip className="h-4 w-4 text-muted-foreground" /> Files
          </p>
        </div>
        <div className="p-5">
          <AttachmentsTab dealId={id} />
        </div>
      </div>

      {/* Add note dialog */}
      <Dialog open={showNote} onOpenChange={o => !o && setShowNote(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Add Note to Deal</DialogTitle></DialogHeader>
          <form onSubmit={handleAddNote} className="space-y-4 pt-2">
            <Textarea value={noteText} onChange={e => setNoteText(e.target.value)} placeholder="What happened? Key decisions, next steps…" rows={4} required />
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setShowNote(false)}>Cancel</Button>
              <Button type="submit" disabled={savingNote || !noteText.trim()}>
                {savingNote ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />Saving…</> : 'Save note'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={showEdit} onOpenChange={o => !o && setShowEdit(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Edit Deal</DialogTitle></DialogHeader>
          {editForm && (
            <form onSubmit={handleSave} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label>Title *</Label>
                <Input value={editForm.title} onChange={e => setEditForm((p: any) => ({ ...p, title: e.target.value }))} required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Value</Label>
                  <Input type="number" min="0" value={editForm.value} onChange={e => setEditForm((p: any) => ({ ...p, value: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Currency</Label>
                  <Input value={editForm.currency} onChange={e => setEditForm((p: any) => ({ ...p, currency: e.target.value }))} maxLength={3} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Probability (%)</Label>
                  <Input type="number" min="0" max="100" value={editForm.probability} onChange={e => setEditForm((p: any) => ({ ...p, probability: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Expected close</Label>
                  <Input type="date" value={editForm.expectedCloseDate} onChange={e => setEditForm((p: any) => ({ ...p, expectedCloseDate: e.target.value }))} />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-1">
                <Button type="button" variant="outline" onClick={() => setShowEdit(false)}>Cancel</Button>
                <Button type="submit" disabled={updateDeal.isPending}>{updateDeal.isPending ? 'Saving…' : 'Save changes'}</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
