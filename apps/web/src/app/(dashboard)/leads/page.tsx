'use client';

import { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LeadTable } from '@/components/leads/LeadTable';
import { LeadForm } from '@/components/leads/LeadForm';
import { useLeads, useBulkLeads } from '@/hooks/useLeads';
import api from '@/lib/api';
import { LeadStatus, LeadSource } from '@bd-crm/shared';
import { Plus, Search, X, Upload, Download, Trash2, Tag } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useDebounce } from '@/hooks/useDebounce';
import { useRouter } from 'next/navigation';
import { exportLeads, exportLeadsPDF } from '@/lib/export';
import { toast } from 'sonner';

export default function LeadsPage() {
  const router = useRouter();
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [source, setSource] = useState('');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [tag, setTag] = useState('');
  const [scoreTier, setScoreTier] = useState<'hot' | 'warm' | 'cold' | ''>('');

  const { data: tagList = [] } = useQuery<{ name: string }[]>({
    queryKey: ['tags'],
    queryFn: async () => { const { data } = await api.get('/tags'); return data; },
  });

  const debouncedSearch = useDebounce(search, 300);

  const scoreBounds = scoreTier === 'hot' ? { scoreMin: 70 } : scoreTier === 'warm' ? { scoreMin: 40, scoreMax: 69 } : scoreTier === 'cold' ? { scoreMax: 39 } : {};

  const { data, isLoading } = useLeads({
    page,
    limit: 25,
    search: debouncedSearch || undefined,
    status: status || undefined,
    source: source || undefined,
    tags: tag || undefined,
    ...scoreBounds,
  });

  const bulkLeads = useBulkLeads();

  const leads = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  // Clear selection when page/filters change
  useEffect(() => {
    setSelectedIds(new Set());
  }, [page, debouncedSearch, status, source, tag]);

  const clearFilters = useCallback(() => {
    setSearch('');
    setStatus('');
    setSource('');
    setTag('');
    setScoreTier('');
    setPage(1);
  }, []);

  const hasFilters = search || status || source || tag || scoreTier;

  async function handleBulkStatus(newStatus: string) {
    try {
      const { count } = await bulkLeads.mutateAsync({ action: 'status', ids: [...selectedIds], status: newStatus });
      toast.success(`Updated ${count} lead(s) to "${newStatus}"`);
      setSelectedIds(new Set());
    } catch {
      toast.error('Bulk update failed');
    }
  }

  async function handleBulkTag(tagName: string) {
    try {
      const { count } = await bulkLeads.mutateAsync({ action: 'tag', ids: [...selectedIds], tag: tagName });
      toast.success(`Tagged ${count} lead(s) with "${tagName}"`);
      setSelectedIds(new Set());
    } catch {
      toast.error('Bulk tag failed');
    }
  }

  async function handleBulkDelete() {
    if (!window.confirm(`Delete ${selectedIds.size} lead(s)? This cannot be undone.`)) return;
    try {
      const { count } = await bulkLeads.mutateAsync({ action: 'delete', ids: [...selectedIds] });
      toast.success(`Deleted ${count} lead(s)`);
      setSelectedIds(new Set());
    } catch {
      toast.error('Bulk delete failed');
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Leads</h1>
          <p className="text-sm text-muted-foreground">
            {total > 0 ? `${total} leads total` : 'No leads yet'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button id="tour-export-leads" variant="outline" onClick={() => exportLeads(leads)} disabled={leads.length === 0}>
            <Download className="h-4 w-4 mr-2" /> Export
          </Button>
          <Button variant="outline" onClick={() => exportLeadsPDF(leads)} disabled={leads.length === 0}>
            <Download className="h-4 w-4 mr-2" /> PDF
          </Button>
          <Button id="tour-import-leads" variant="outline" onClick={() => router.push('/leads/import')}>
            <Upload className="h-4 w-4 mr-2" /> Import
          </Button>
          <Button id="tour-add-lead" onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4 mr-2" /> Add Lead
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div id="tour-leads-search" className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search name, email, company..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9"
          />
        </div>

        <Select value={status} onValueChange={(v) => { setStatus(v === 'all' ? '' : v); setPage(1); }}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {Object.values(LeadStatus).map((s) => (
              <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={source} onValueChange={(v) => { setSource(v === 'all' ? '' : v); setPage(1); }}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Source" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sources</SelectItem>
            {Object.values(LeadSource).map((s) => (
              <SelectItem key={s} value={s} className="capitalize">{s.replace('_', ' ')}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {tagList.length > 0 && (
          <Select value={tag} onValueChange={(v) => { setTag(v === 'all' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-36">
              <Tag className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
              <SelectValue placeholder="Tag" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All tags</SelectItem>
              {tagList.map((t) => (
                <SelectItem key={t.name} value={t.name}>{t.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {/* Score tier chips */}
        <div className="flex items-center gap-1.5">
          {([
            { key: 'hot',  label: 'Hot',  cls: scoreTier === 'hot'  ? 'bg-green-600 text-white border-green-600'  : 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100' },
            { key: 'warm', label: 'Warm', cls: scoreTier === 'warm' ? 'bg-yellow-500 text-white border-yellow-500' : 'bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100' },
            { key: 'cold', label: 'Cold', cls: scoreTier === 'cold' ? 'bg-red-600 text-white border-red-600'   : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100' },
          ] as const).map(({ key, label, cls }) => (
            <button
              key={key}
              onClick={() => { setScoreTier(scoreTier === key ? '' : key); setPage(1); }}
              className={`inline-flex items-center px-2.5 py-1 rounded-full border text-xs font-medium transition-colors ${cls}`}
            >
              {label}
            </button>
          ))}
        </div>

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <X className="h-4 w-4 mr-1" /> Clear
          </Button>
        )}
      </div>

      {/* Bulk action bar */}
      {selectedIds.size > 0 && (
        <div className="flex items-center gap-3 px-4 py-2.5 bg-primary/5 border border-primary/20 rounded-lg">
          <span className="text-sm font-medium text-foreground">{selectedIds.size} selected</span>
          <div className="h-4 w-px bg-border" />
          <Select onValueChange={handleBulkStatus} disabled={bulkLeads.isPending}>
            <SelectTrigger className="h-8 w-44 text-xs">
              <SelectValue placeholder="Set status…" />
            </SelectTrigger>
            <SelectContent>
              {Object.values(LeadStatus).map((s) => (
                <SelectItem key={s} value={s} className="capitalize text-xs">{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {tagList.length > 0 && (
            <Select onValueChange={handleBulkTag} disabled={bulkLeads.isPending}>
              <SelectTrigger className="h-8 w-36 text-xs">
                <Tag className="h-3.5 w-3.5 mr-1 text-muted-foreground" />
                <SelectValue placeholder="Add tag…" />
              </SelectTrigger>
              <SelectContent>
                {tagList.map((t) => (
                  <SelectItem key={t.name} value={t.name} className="text-xs">{t.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button
            size="sm"
            variant="destructive"
            disabled={bulkLeads.isPending}
            onClick={handleBulkDelete}
            className="h-8 text-xs"
          >
            <Trash2 className="h-3.5 w-3.5 mr-1.5" />
            Delete
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setSelectedIds(new Set())}
            className="h-8 text-xs ml-auto"
          >
            <X className="h-3.5 w-3.5 mr-1" /> Clear selection
          </Button>
        </div>
      )}

      {/* Table */}
      <div id="tour-leads-table">
        <LeadTable
          leads={leads}
          isLoading={isLoading}
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
        />
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Create sheet */}
      <LeadForm open={showCreate} onClose={() => setShowCreate(false)} />
    </div>
  );
}
