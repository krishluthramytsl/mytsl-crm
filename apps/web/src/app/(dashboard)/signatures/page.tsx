'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSignatures, useSignatureStats, useCreateSignature, useSendSignature, useDeleteSignature, Signature } from '@/hooks/useSignatures';
import { useLeads } from '@/hooks/useLeads';
import { cn, formatDate } from '@/lib/utils';
import { Plus, Send, Copy, Trash2, PenLine, CheckCircle, XCircle, Eye, Clock, MoreHorizontal } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  draft:    { label: 'Draft',    className: 'bg-gray-50 text-gray-600 border-gray-200' },
  sent:     { label: 'Sent',     className: 'bg-blue-50 text-blue-600 border-blue-200' },
  viewed:   { label: 'Viewed',   className: 'bg-yellow-50 text-yellow-600 border-yellow-200' },
  signed:   { label: 'Signed',   className: 'bg-green-50 text-green-600 border-green-200' },
  declined: { label: 'Declined', className: 'bg-red-50 text-red-600 border-red-200' },
};

function CreateDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: leadsData } = useLeads({ limit: 100 });
  const leads = leadsData?.leads ?? [];
  const create = useCreateSignature();
  const [form, setForm] = useState({ leadId: '', title: '', signerName: '', signerEmail: '' });
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setError('');
    try {
      await create.mutateAsync(form);
      onClose();
      setForm({ leadId: '', title: '', signerName: '', signerEmail: '' });
    } catch (err: any) { setError(err.response?.data?.error ?? 'Failed'); }
  }

  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>New signature request</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label>Lead *</Label>
            <Select value={form.leadId} onValueChange={v => setForm(p => ({ ...p, leadId: v }))}>
              <SelectTrigger><SelectValue placeholder="Select lead" /></SelectTrigger>
              <SelectContent>
                {leads.map((l: any) => <SelectItem key={l.id} value={l.id}>{l.firstName} {l.lastName} {l.company ? `(${l.company})` : ''}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sig-title">Document title *</Label>
            <Input id="sig-title" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="Service Agreement" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sig-name">Signer name *</Label>
              <Input id="sig-name" value={form.signerName} onChange={e => setForm(p => ({ ...p, signerName: e.target.value }))} placeholder="John Doe" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sig-email">Signer email *</Label>
              <Input id="sig-email" type="email" value={form.signerEmail} onChange={e => setForm(p => ({ ...p, signerEmail: e.target.value }))} placeholder="john@company.com" required />
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-3 pt-1">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={create.isPending || !form.leadId || !form.title || !form.signerName || !form.signerEmail}>
              {create.isPending ? 'Creating...' : 'Create request'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function SignaturesPage() {
  const router = useRouter();
  const { data: sigs = [], isLoading } = useSignatures();
  const { data: stats } = useSignatureStats();
  const sendSig   = useSendSignature();
  const deleteSig = useDeleteSignature();

  const [showCreate,    setShowCreate]    = useState(false);
  const [statusFilter,  setStatusFilter]  = useState('all');
  const [sentLink,      setSentLink]      = useState<{ name: string; url: string } | null>(null);

  const filtered = statusFilter === 'all' ? sigs : sigs.filter((s: Signature) => s.status === statusFilter);

  async function handleSend(sig: Signature) {
    const result = await sendSig.mutateAsync(sig.id);
    if (result.signUrl) setSentLink({ name: sig.title, url: result.signUrl });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">e-Signatures</h1>
          <p className="text-sm text-muted-foreground">Send signature requests and track signing status.</p>
        </div>
        <Button onClick={() => setShowCreate(true)}><Plus className="h-4 w-4 mr-2" />New request</Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {[
          { label: 'Total', value: stats?.total ?? 0 },
          { label: 'Sent', value: stats?.sent ?? 0 },
          { label: 'Viewed', value: stats?.viewed ?? 0 },
          { label: 'Signed', value: stats?.signed ?? 0 },
          { label: 'Declined', value: stats?.declined ?? 0 },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-xl font-bold text-foreground mt-1">{value}</p>
          </div>
        ))}
      </div>

      {/* Sign link copy dialog */}
      {sentLink && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 flex items-center gap-4">
          <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-green-800">Signature request sent for "{sentLink.name}"</p>
            <p className="text-xs text-green-600 truncate mt-0.5">{sentLink.url}</p>
          </div>
          <Button size="sm" variant="outline" className="flex-shrink-0 border-green-300"
            onClick={() => { navigator.clipboard.writeText(sentLink.url); }}>
            <Copy className="h-3.5 w-3.5 mr-1" />Copy link
          </Button>
          <button onClick={() => setSentLink(null)} className="text-green-400 hover:text-green-600">×</button>
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex items-center gap-1 border-b border-border">
        {['all', 'draft', 'sent', 'viewed', 'signed', 'declined'].map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={cn('px-3 py-2 text-sm font-medium border-b-2 -mb-px capitalize transition-colors',
              statusFilter === s ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
            )}>{s}</button>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {isLoading ? (
          <p className="px-6 py-8 text-sm text-muted-foreground">Loading...</p>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <PenLine className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium text-foreground">No signature requests yet</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                {['Document', 'Signer', 'Lead', 'Status', 'Sent', 'Signed'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">{h}</th>
                ))}
                <th className="px-4 py-3 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((sig: Signature) => {
                const cfg = STATUS_CONFIG[sig.status] ?? STATUS_CONFIG['draft']!;
                return (
                  <tr key={sig.id} className="hover:bg-muted/20 transition-colors cursor-pointer" onClick={() => router.push(`/signatures/${sig.id}`)}>
                    <td className="px-4 py-3 font-medium text-foreground">{sig.title}</td>
                    <td className="px-4 py-3">
                      <p className="text-foreground">{sig.signerName}</p>
                      <p className="text-xs text-muted-foreground">{sig.signerEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {sig.lead ? `${sig.lead.firstName} ${sig.lead.lastName}` : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className={cn('text-xs', cfg.className)}>{cfg.label}</Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{sig.sentAt ? formatDate(sig.sentAt) : '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{sig.signedAt ? formatDate(sig.signedAt) : '—'}</td>
                    <td className="px-4 py-3">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {sig.status === 'draft' && (
                            <DropdownMenuItem onClick={() => handleSend(sig)} disabled={sendSig.isPending}>
                              <Send className="h-3.5 w-3.5 mr-2" />Send request
                            </DropdownMenuItem>
                          )}
                          {['sent', 'viewed'].includes(sig.status) && (
                            <DropdownMenuItem onClick={() => {
                              const url = `${window.location.origin}/sign/${sig.token}`;
                              navigator.clipboard.writeText(url);
                            }}>
                              <Copy className="h-3.5 w-3.5 mr-2" />Copy sign link
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem className="text-destructive"
                            onClick={() => { if (confirm('Delete this signature request?')) deleteSig.mutate(sig.id); }}>
                            <Trash2 className="h-3.5 w-3.5 mr-2" />Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <CreateDialog open={showCreate} onClose={() => setShowCreate(false)} />
    </div>
  );
}
