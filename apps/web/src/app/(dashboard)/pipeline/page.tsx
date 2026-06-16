'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { KanbanBoard } from '@/components/pipeline/KanbanBoard';
import { usePipeline, useCreateDeal } from '@/hooks/useDeals';
import { useLeads } from '@/hooks/useLeads';
import { Plus, Download } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { exportDeals, exportDealsPDF } from '@/lib/export';

export default function PipelinePage() {
  const { data: deals = [], isLoading } = usePipeline();
  const { data: leadsData } = useLeads({ limit: 50 });
  const createDeal = useCreateDeal();

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ leadId: '', title: '', value: '', currency: 'INR', stage: 'discovery', probability: '0' });

  const totalValue = deals
    .filter((d: any) => !['closed_lost'].includes(d.stage))
    .reduce((sum: number, d: any) => sum + Number(d.value ?? 0), 0);

  const wonValue = deals
    .filter((d: any) => d.stage === 'closed_won')
    .reduce((sum: number, d: any) => sum + Number(d.value ?? 0), 0);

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

      {/* Board */}
      {isLoading ? (
        <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
          Loading pipeline...
        </div>
      ) : (
        <div id="tour-kanban" className="flex-1 overflow-hidden">
          <KanbanBoard deals={deals} />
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
                  {['discovery', 'proposal', 'negotiation', 'closed_won', 'closed_lost'].map((s) => (
                    <SelectItem key={s} value={s} className="capitalize">
                      {s.replace('_', ' ')}
                    </SelectItem>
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
