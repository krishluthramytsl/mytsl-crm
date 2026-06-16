'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { KanbanBoard } from '@/components/pipeline/KanbanBoard';
import { usePipeline, useCreateDeal, useDeleteDeal } from '@/hooks/useDeals';
import { useLeads } from '@/hooks/useLeads';
import { Plus, Download, LayoutGrid, List, ExternalLink, Trash2, MoreHorizontal } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { formatCurrency } from '@/lib/utils';
import { exportDeals, exportDealsPDF } from '@/lib/export';

const STAGE_LABEL: Record<string, string> = {
  discovery:   'Discovery',
  proposal:    'Proposal',
  negotiation: 'Negotiation',
  closed_won:  'Closed Won',
  closed_lost: 'Closed Lost',
};

const STAGE_COLOR: Record<string, string> = {
  discovery:   'bg-blue-100 text-blue-800',
  proposal:    'bg-yellow-100 text-yellow-800',
  negotiation: 'bg-purple-100 text-purple-800',
  closed_won:  'bg-green-100 text-green-800',
  closed_lost: 'bg-red-100 text-red-800',
};

export default function PipelinePage() {
  const router = useRouter();
  const { data: deals = [], isLoading } = usePipeline();
  const { data: leadsData } = useLeads({ limit: 50 });
  const createDeal = useCreateDeal();
  const deleteDeal = useDeleteDeal();

  const [view, setView] = useState<'board' | 'list'>('board');
  const [showCreate, setShowCreate] = useState(false);
  const [stageFilter, setStageFilter] = useState('');
  const [form, setForm] = useState({ leadId: '', title: '', value: '', currency: 'INR', stage: 'discovery', probability: '0' });

  const totalValue = deals
    .filter((d: any) => !['closed_lost'].includes(d.stage))
    .reduce((sum: number, d: any) => sum + Number(d.value ?? 0), 0);

  const wonValue = deals
    .filter((d: any) => d.stage === 'closed_won')
    .reduce((sum: number, d: any) => sum + Number(d.value ?? 0), 0);

  const filteredDeals = stageFilter
    ? deals.filter((d: any) => d.stage === stageFilter)
    : deals;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await createDeal.mutateAsync({
        leadId: form.leadId,
        title: form.title,
        value: parseFloat(form.value) || 0,
        currency: form.currency,
        stage: form.stage,
        probability: parseInt(form.probability) || 0,
      });
      setShowCreate(false);
      setForm({ leadId: '', title: '', value: '', currency: 'INR', stage: 'discovery', probability: '0' });
    } catch {}
  }

  return (
    <div className="space-y-5 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Pipeline</h1>
          <p id="tour-pipeline-summary" className="text-sm text-muted-foreground">
            {deals.length} deals · {formatCurrency(totalValue)} pipeline · {formatCurrency(wonValue)} won
          </p>
        </div>
        <div className="flex gap-2">
          {/* View toggle */}
          <div className="flex border border-border rounded-lg overflow-hidden">
            <button
              onClick={() => setView('board')}
              className={`px-3 py-1.5 text-sm flex items-center gap-1.5 transition-colors ${view === 'board' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted text-muted-foreground'}`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Board
            </button>
            <button
              onClick={() => setView('list')}
              className={`px-3 py-1.5 text-sm flex items-center gap-1.5 transition-colors ${view === 'list' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted text-muted-foreground'}`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
          </div>
          <Button id="tour-export-deals" variant="outline" onClick={() => exportDeals(deals)} disabled={deals.length === 0}>
            <Download className="h-4 w-4 mr-2" /> Export
          </Button>
          <Button variant="outline" onClick={() => exportDealsPDF(deals)} disabled={deals.length === 0}>
            <Download className="h-4 w-4 mr-2" /> PDF
          </Button>
          <Button id="tour-add-deal" onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4 mr-2" /> Add Deal
          </Button>
        </div>
      </div>

      {/* Board or List */}
      {isLoading ? (
        <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
          Loading pipeline...
        </div>
      ) : view === 'board' ? (
        <div id="tour-kanban" className="flex-1 overflow-hidden">
          <KanbanBoard deals={deals} />
        </div>
      ) : (
        <div className="flex-1 flex flex-col gap-3">
          {/* List view stage filter */}
          <div className="flex items-center gap-3">
            <Select value={stageFilter} onValueChange={setStageFilter}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="All stages" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All stages</SelectItem>
                {Object.entries(STAGE_LABEL).map(([v, l]) => (
                  <SelectItem key={v} value={v}>{l}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-sm text-muted-foreground">{filteredDeals.length} deals</span>
          </div>

          <div className="rounded-xl border border-border bg-card overflow-hidden">
            {filteredDeals.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <p className="text-muted-foreground">No deals found</p>
                <Button size="sm" onClick={() => setShowCreate(true)}>
                  <Plus className="h-3.5 w-3.5 mr-1.5" /> Add your first deal
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Deal</TableHead>
                    <TableHead>Lead</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Probability</TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDeals.map((deal: any) => (
                    <TableRow
                      key={deal.id}
                      className="cursor-pointer"
                      onClick={() => router.push(`/pipeline/${deal.id}`)}
                    >
                      <TableCell>
                        <p className="font-medium text-foreground">{deal.title}</p>
                      </TableCell>
                      <TableCell>
                        {deal.lead ? (
                          <div>
                            <p className="text-sm text-foreground">
                              {deal.lead.firstName} {deal.lead.lastName}
                            </p>
                            {deal.lead.company && (
                              <p className="text-xs text-muted-foreground">{deal.lead.company}</p>
                            )}
                          </div>
                        ) : (
                          <span className="text-sm text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STAGE_COLOR[deal.stage] ?? ''}`}>
                          {STAGE_LABEL[deal.stage] ?? deal.stage}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm font-semibold text-foreground">
                          {formatCurrency(Number(deal.value), deal.currency ?? 'INR')}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 w-32">
                          <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-primary rounded-full" style={{ width: `${deal.probability ?? 0}%` }} />
                          </div>
                          <span className="text-xs text-muted-foreground w-8 text-right">{deal.probability ?? 0}%</span>
                        </div>
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger className="h-8 w-8 inline-flex items-center justify-center rounded-md hover:bg-accent transition-colors">
                            <MoreHorizontal className="h-4 w-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => router.push(`/pipeline/${deal.id}`)}>
                              <ExternalLink className="h-4 w-4 mr-2" /> View detail
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive" onClick={() => deleteDeal.mutate(deal.id)}>
                              <Trash2 className="h-4 w-4 mr-2" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </div>
      )}

      {/* Create deal dialog */}
      <Dialog open={showCreate} onOpenChange={(o) => !o && setShowCreate(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Deal</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreate} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label>Lead *</Label>
              <Select value={form.leadId} onValueChange={(v) => setForm((p) => ({ ...p, leadId: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a lead" />
                </SelectTrigger>
                <SelectContent>
                  {(leadsData?.data ?? []).map((lead: any) => (
                    <SelectItem key={lead.id} value={lead.id}>
                      {lead.firstName} {lead.lastName} {lead.company ? `· ${lead.company}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="title">Deal title *</Label>
              <Input
                id="title"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. TechCorp Enterprise Plan"
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="value">Value</Label>
                <Input
                  id="value"
                  type="number"
                  min="0"
                  value={form.value}
                  onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))}
                  placeholder="0"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Currency</Label>
                <Select value={form.currency} onValueChange={(v) => setForm((p) => ({ ...p, currency: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD'].map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="probability">Probability %</Label>
                <Input
                  id="probability"
                  type="number"
                  min="0"
                  max="100"
                  value={form.probability}
                  onChange={(e) => setForm((p) => ({ ...p, probability: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Stage</Label>
              <Select value={form.stage} onValueChange={(v) => setForm((p) => ({ ...p, stage: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(STAGE_LABEL).map(([v, l]) => (
                    <SelectItem key={v} value={v}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createDeal.isPending || !form.leadId || !form.title}>
                {createDeal.isPending ? 'Creating...' : 'Create deal'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
