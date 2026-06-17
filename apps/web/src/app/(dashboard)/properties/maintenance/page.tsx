'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useMaintenance, useCreateMaintenance, useUpdateMaintenance, useDeleteMaintenance } from '@/hooks/useProperties';
import { Wrench, Plus, Search, Pencil, Trash2, ChevronLeft, ChevronRight, Filter } from 'lucide-react';
import Link from 'next/link';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal } from 'lucide-react';

function fmtDate(d?: string | null) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
function fmtGBP(v?: number | null) {
  if (!v && v !== 0) return '—';
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(v);
}

const PRIORITY_COLOR: Record<string, string> = {
  low: 'bg-gray-100 text-gray-600', medium: 'bg-yellow-100 text-yellow-700',
  high: 'bg-orange-100 text-orange-700', urgent: 'bg-red-100 text-red-700',
  emergency: 'bg-red-600 text-white',
};

const STATUS_LABEL: Record<string, string> = {
  reported: 'Reported', triaged: 'Triaged', contractor_assigned: 'Contractor Assigned',
  in_progress: 'In Progress', awaiting_parts: 'Awaiting Parts', awaiting_access: 'Awaiting Access',
  completed: 'Completed', closed: 'Closed', cancelled: 'Cancelled',
};

const CATEGORIES = ['Plumbing', 'Electrical', 'Heating', 'Roofing', 'Structural', 'Damp', 'Pest Control', 'Locks & Security', 'Appliances', 'Decoration', 'Garden', 'Other'];

export default function MaintenancePage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [page, setPage] = useState(1);

  const [showDialog, setShowDialog] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [form, setForm] = useState({ title: '', description: '', category: '', priority: 'medium', status: 'reported', contractor: '', contractorPhone: '', estimatedCost: '', scheduledDate: '', notes: '', propertyId: '' });

  const createMaintenance = useCreateMaintenance();
  const updateMaintenance = useUpdateMaintenance();
  const deleteMaintenance = useDeleteMaintenance();

  const filters: Record<string, any> = { page };
  if (status) filters.status = status;
  if (priority) filters.priority = priority;

  const { data, isLoading } = useMaintenance(filters);
  const items = data?.data ?? [];
  const totalPages = data?.totalPages ?? 1;

  const filtered = search
    ? items.filter((m: any) => m.title.toLowerCase().includes(search.toLowerCase()) || m.property?.addressLine1?.toLowerCase().includes(search.toLowerCase()))
    : items;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body: any = { ...form };
    if (body.estimatedCost) body.estimatedCost = parseFloat(body.estimatedCost); else delete body.estimatedCost;
    if (!body.scheduledDate) delete body.scheduledDate;
    if (!body.propertyId) delete body.propertyId;
    if (editItem) await updateMaintenance.mutateAsync({ id: editItem.id, ...body });
    else await createMaintenance.mutateAsync(body);
    setShowDialog(false); setEditItem(null);
    setForm({ title: '', description: '', category: '', priority: 'medium', status: 'reported', contractor: '', contractorPhone: '', estimatedCost: '', scheduledDate: '', notes: '', propertyId: '' });
  }

  const hasFilters = status || priority;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Maintenance</h1>
          <p className="text-sm text-muted-foreground mt-0.5">All maintenance issues across your portfolio</p>
        </div>
        <Button onClick={() => { setEditItem(null); setShowDialog(true); }}><Plus className="h-4 w-4 mr-2" />Log Issue</Button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search issues or property..." value={search} onChange={e => setSearch(e.target.value)} />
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
            {['low', 'medium', 'high', 'urgent', 'emergency'].map(p => <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>)}
          </SelectContent>
        </Select>
        {hasFilters && <Button variant="ghost" size="sm" onClick={() => { setStatus(''); setPriority(''); setPage(1); }}>Clear <span className="ml-1 text-muted-foreground">×</span></Button>}
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {isLoading ? (
          <div className="py-16 text-center text-sm text-muted-foreground">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Wrench className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No maintenance issues found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Issue</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Property</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Priority</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Reported</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Contractor</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Est. Cost</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((m: any) => (
                  <tr key={m.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{m.title}</p>
                      {m.category && <p className="text-xs text-muted-foreground mt-0.5">{m.category}</p>}
                    </td>
                    <td className="px-4 py-3">
                      {m.property ? (
                        <Link href={`/properties/${m.propertyId}`} className="text-primary hover:underline text-xs">
                          {m.property.addressLine1}, {m.property.postcode}
                        </Link>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${PRIORITY_COLOR[m.priority]}`}>{m.priority}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${['completed','closed'].includes(m.status) ? 'bg-green-100 text-green-700' : ['reported','triaged'].includes(m.status) ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {STATUS_LABEL[m.status] ?? m.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{fmtDate(m.reportedAt)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{m.contractor ?? '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{fmtGBP(m.estimatedCost)}</td>
                    <td className="px-4 py-3">
                      <DropdownMenu>
                        <DropdownMenuTrigger className="h-7 w-7 flex items-center justify-center rounded hover:bg-accent">
                          <MoreHorizontal className="h-3.5 w-3.5" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => {
                            setEditItem(m);
                            setForm({ title: m.title, description: m.description ?? '', category: m.category ?? '', priority: m.priority, status: m.status, contractor: m.contractor ?? '', contractorPhone: m.contractorPhone ?? '', estimatedCost: m.estimatedCost ? String(m.estimatedCost) : '', scheduledDate: m.scheduledDate?.slice(0,10) ?? '', notes: m.notes ?? '', propertyId: m.propertyId });
                            setShowDialog(true);
                          }}><Pencil className="h-4 w-4 mr-2" />Edit</DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive" onClick={() => deleteMaintenance.mutate(m.id)}><Trash2 className="h-4 w-4 mr-2" />Delete</DropdownMenuItem>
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

      {/* Pagination */}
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
          <DialogHeader><DialogTitle>{editItem ? 'Edit Issue' : 'Log Maintenance Issue'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5"><Label>Title *</Label><Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Boiler not working" required /></div>
            <div className="space-y-1.5"><Label>Description</Label><textarea className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none" rows={2} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Category</Label>
                <Select value={form.category} onValueChange={v => setForm(p => ({ ...p, category: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Priority</Label>
                <Select value={form.priority} onValueChange={v => setForm(p => ({ ...p, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{['low','medium','high','urgent','emergency'].map(p => <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(STATUS_LABEL).map(([v,l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Est. cost (£)</Label><Input type="number" min="0" value={form.estimatedCost} onChange={e => setForm(p => ({ ...p, estimatedCost: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Contractor</Label><Input value={form.contractor} onChange={e => setForm(p => ({ ...p, contractor: e.target.value }))} placeholder="ABC Plumbing" /></div>
              <div className="space-y-1.5"><Label>Contractor phone</Label><Input value={form.contractorPhone} onChange={e => setForm(p => ({ ...p, contractorPhone: e.target.value }))} /></div>
              <div className="col-span-2 space-y-1.5"><Label>Scheduled date</Label><Input type="date" value={form.scheduledDate} onChange={e => setForm(p => ({ ...p, scheduledDate: e.target.value }))} /></div>
            </div>
            <div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button><Button type="submit">{editItem ? 'Save' : 'Log Issue'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
