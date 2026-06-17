'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useComplaints, useCreateComplaint, useUpdateComplaint, useDeleteComplaint } from '@/hooks/useProperties';
import { MessageSquare, Plus, Search, Pencil, Trash2, ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import Link from 'next/link';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

function fmtDate(d?: string | null) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

const PRIORITY_COLOR: Record<string, string> = {
  low: 'bg-gray-100 text-gray-600', medium: 'bg-yellow-100 text-yellow-700',
  high: 'bg-orange-100 text-orange-700', urgent: 'bg-red-100 text-red-700',
};

const STATUS_LABEL: Record<string, string> = {
  open: 'Open', under_review: 'Under Review', awaiting_response: 'Awaiting Response',
  escalated: 'Escalated', resolved: 'Resolved', closed: 'Closed',
};

const COMPLAINT_CATEGORIES = ['Noise', 'Damp & Mould', 'Repairs Overdue', 'Rent Dispute', 'Neighbour Dispute', 'Anti-Social Behaviour', 'Property Condition', 'Agent Conduct', 'Other'];

export default function ComplaintsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [page, setPage] = useState(1);

  const [showDialog, setShowDialog] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [form, setForm] = useState({ title: '', description: '', category: '', priority: 'medium', status: 'open', targetResolutionDate: '', notes: '', propertyId: '' });

  const createComplaint = useCreateComplaint();
  const updateComplaint = useUpdateComplaint();
  const deleteComplaint = useDeleteComplaint();

  const filters: Record<string, any> = { page };
  if (status) filters.status = status;
  if (priority) filters.priority = priority;

  const { data, isLoading } = useComplaints(filters);
  const items = data?.data ?? [];
  const totalPages = data?.totalPages ?? 1;

  const filtered = search
    ? items.filter((c: any) => c.title.toLowerCase().includes(search.toLowerCase()) || c.property?.addressLine1?.toLowerCase().includes(search.toLowerCase()))
    : items;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body: any = { ...form };
    if (!body.targetResolutionDate) delete body.targetResolutionDate;
    if (!body.propertyId) delete body.propertyId;
    if (editItem) await updateComplaint.mutateAsync({ id: editItem.id, ...body });
    else await createComplaint.mutateAsync(body);
    setShowDialog(false); setEditItem(null);
    setForm({ title: '', description: '', category: '', priority: 'medium', status: 'open', targetResolutionDate: '', notes: '', propertyId: '' });
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Complaints</h1>
          <p className="text-sm text-muted-foreground mt-0.5">All complaints across your portfolio</p>
        </div>
        <Button onClick={() => { setEditItem(null); setShowDialog(true); }}><Plus className="h-4 w-4 mr-2" />Log Complaint</Button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search complaints or property..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={status || '_all'} onValueChange={v => { setStatus(v === '_all' ? '' : v); setPage(1); }}>
          <SelectTrigger className="w-44"><SelectValue placeholder="All statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="_all">All statuses</SelectItem>
            {Object.entries(STATUS_LABEL).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={priority || '_all'} onValueChange={v => { setPriority(v === '_all' ? '' : v); setPage(1); }}>
          <SelectTrigger className="w-36"><SelectValue placeholder="All priorities" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="_all">All priorities</SelectItem>
            {['low', 'medium', 'high', 'urgent'].map(p => <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>)}
          </SelectContent>
        </Select>
        {(status || priority) && <Button variant="ghost" size="sm" onClick={() => { setStatus(''); setPriority(''); setPage(1); }}>Clear <span className="ml-1 text-muted-foreground">×</span></Button>}
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {isLoading ? (
          <div className="py-16 text-center text-sm text-muted-foreground">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <MessageSquare className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No complaints found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Complaint</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Property</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Priority</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Reported</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Target</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((c: any) => (
                  <tr key={c.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{c.title}</p>
                      {c.category && <p className="text-xs text-muted-foreground mt-0.5">{c.category}</p>}
                      {c.resolution && <p className="text-xs text-green-700 mt-1 bg-green-50 px-1.5 py-0.5 rounded inline-block">Resolved: {c.resolution.substring(0, 40)}{c.resolution.length > 40 ? '…' : ''}</p>}
                    </td>
                    <td className="px-4 py-3">
                      {c.property ? (
                        <Link href={`/properties/${c.propertyId}`} className="text-primary hover:underline text-xs">
                          {c.property.addressLine1}, {c.property.postcode}
                        </Link>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${PRIORITY_COLOR[c.priority]}`}>{c.priority}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${['resolved','closed'].includes(c.status) ? 'bg-green-100 text-green-700' : c.status === 'escalated' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {STATUS_LABEL[c.status] ?? c.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{fmtDate(c.reportedAt)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{fmtDate(c.targetResolutionDate)}</td>
                    <td className="px-4 py-3">
                      <DropdownMenu>
                        <DropdownMenuTrigger className="h-7 w-7 flex items-center justify-center rounded hover:bg-accent">
                          <MoreHorizontal className="h-3.5 w-3.5" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => {
                            setEditItem(c);
                            setForm({ title: c.title, description: c.description ?? '', category: c.category ?? '', priority: c.priority, status: c.status, targetResolutionDate: c.targetResolutionDate?.slice(0,10) ?? '', notes: c.notes ?? '', propertyId: c.propertyId });
                            setShowDialog(true);
                          }}><Pencil className="h-4 w-4 mr-2" />Edit</DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive" onClick={() => deleteComplaint.mutate(c.id)}><Trash2 className="h-4 w-4 mr-2" />Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="h-4 w-4" /></Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      )}

      {/* Dialog */}
      <Dialog open={showDialog} onOpenChange={o => !o && (setShowDialog(false), setEditItem(null))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{editItem ? 'Edit Complaint' : 'Log Complaint'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5"><Label>Title *</Label><Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Noise from neighbours" required /></div>
            <div className="space-y-1.5"><Label>Description</Label><textarea className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none" rows={2} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Category</Label>
                <Select value={form.category} onValueChange={v => setForm(p => ({ ...p, category: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{COMPLAINT_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Priority</Label>
                <Select value={form.priority} onValueChange={v => setForm(p => ({ ...p, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{['low','medium','high','urgent'].map(p => <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(STATUS_LABEL).map(([v,l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Target resolution</Label><Input type="date" value={form.targetResolutionDate} onChange={e => setForm(p => ({ ...p, targetResolutionDate: e.target.value }))} /></div>
            </div>
            <div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button><Button type="submit">{editItem ? 'Save' : 'Log Complaint'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
