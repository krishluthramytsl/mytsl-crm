'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useQuotes, useQuoteStats, useCreateQuote, useUpdateQuote, useDeleteQuote, useSendQuote, useUpdateQuoteStatus, useCreatePaymentLink, Quote, QuoteItem } from '@/hooks/useQuotes';
import { useLeads } from '@/hooks/useLeads';
import { useProducts } from '@/hooks/useProducts';
import { cn, formatDate } from '@/lib/utils';
import { Plus, Trash2, Printer, Send, MoreHorizontal, FileText, CheckCircle, XCircle, Eye, Clock, Link2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
  draft:    { label: 'Draft',    className: 'bg-gray-50 text-gray-600 border-gray-200',    icon: <FileText className="h-3 w-3" /> },
  sent:     { label: 'Sent',     className: 'bg-blue-50 text-blue-600 border-blue-200',    icon: <Send className="h-3 w-3" /> },
  viewed:   { label: 'Viewed',   className: 'bg-yellow-50 text-yellow-600 border-yellow-200', icon: <Eye className="h-3 w-3" /> },
  accepted: { label: 'Accepted', className: 'bg-green-50 text-green-600 border-green-200', icon: <CheckCircle className="h-3 w-3" /> },
  declined: { label: 'Declined', className: 'bg-red-50 text-red-600 border-red-200',       icon: <XCircle className="h-3 w-3" /> },
};

const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD'];

function fmtCurrency(value: number, currency: string) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(value);
}

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG['draft']!;
  return (
    <Badge variant="outline" className={cn('flex items-center gap-1 text-xs', cfg.className)}>
      {cfg.icon}{cfg.label}
    </Badge>
  );
}

// ─── Empty line item ──────────────────────────────────────────────────────────

const emptyItem = (): QuoteItem => ({ description: '', qty: 1, rate: 0, amount: 0 });

// ─── Print helper ─────────────────────────────────────────────────────────────

function printQuote(quote: Quote) {
  const leadName = quote.lead ? `${quote.lead.firstName} ${quote.lead.lastName}` : '';
  const rows = (quote.items as QuoteItem[]).map(i =>
    `<tr><td>${i.description}</td><td style="text-align:right">${i.qty}</td><td style="text-align:right">${fmtCurrency(i.rate, quote.currency)}</td><td style="text-align:right">${fmtCurrency(i.qty * i.rate, quote.currency)}</td></tr>`
  ).join('');
  const w = window.open('', '_blank')!;
  w.document.write(`<!DOCTYPE html><html><head><title>${quote.title}</title><style>
    body{font-family:sans-serif;padding:40px;color:#111}h1{font-size:22px;margin-bottom:4px}
    .meta{color:#666;font-size:13px;margin-bottom:32px}
    table{width:100%;border-collapse:collapse;font-size:14px}
    th{background:#f5f5f5;padding:8px 12px;text-align:left;border-bottom:2px solid #ddd}
    td{padding:8px 12px;border-bottom:1px solid #eee}
    .totals{margin-top:16px;text-align:right;font-size:14px}
    .total-row{font-size:17px;font-weight:bold;margin-top:8px}
    .notes{margin-top:24px;color:#555;font-size:13px}
    @media print{button{display:none}}
  </style></head><body>
  <h1>${quote.title}</h1>
  <div class="meta">Quote #${quote.id.slice(-6).toUpperCase()} &nbsp;·&nbsp; ${leadName} ${quote.lead?.company ? `(${quote.lead.company})` : ''} &nbsp;·&nbsp; ${formatDate(quote.createdAt)}</div>
  <table><thead><tr><th>Description</th><th style="text-align:right">Qty</th><th style="text-align:right">Rate</th><th style="text-align:right">Amount</th></tr></thead>
  <tbody>${rows}</tbody></table>
  <div class="totals">
    <div>Subtotal: ${fmtCurrency(Number(quote.subtotal), quote.currency)}</div>
    ${Number(quote.taxRate) > 0 ? `<div>Tax (${quote.taxRate}%): ${fmtCurrency(Number(quote.total) - Number(quote.subtotal), quote.currency)}</div>` : ''}
    <div class="total-row">Total: ${fmtCurrency(Number(quote.total), quote.currency)}</div>
  </div>
  ${quote.notes ? `<div class="notes"><strong>Notes:</strong><br>${quote.notes}</div>` : ''}
  <br><button onclick="window.print()">Print / Save as PDF</button>
  </body></html>`);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 400);
}

// ─── Line-item editor ─────────────────────────────────────────────────────────

function LineItemEditor({ items, onChange }: { items: QuoteItem[]; onChange: (items: QuoteItem[]) => void }) {
  const { data: products = [] } = useProducts(true);
  const [showCatalog, setShowCatalog] = useState(false);

  function update(idx: number, field: keyof QuoteItem, value: string | number) {
    const next = items.map((item, i) => {
      if (i !== idx) return item;
      const updated = { ...item, [field]: field === 'description' ? value : Number(value) || 0 };
      updated.amount = updated.qty * updated.rate;
      return updated;
    });
    onChange(next);
  }

  function remove(idx: number) { onChange(items.filter((_, i) => i !== idx)); }
  function add() { onChange([...items, emptyItem()]); }

  function addFromProduct(p: any) {
    onChange([...items, { description: p.name, qty: 1, rate: Number(p.price), amount: Number(p.price) }]);
    setShowCatalog(false);
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-12 gap-1 text-xs font-medium text-muted-foreground px-1">
        <span className="col-span-5">Description</span>
        <span className="col-span-2 text-right">Qty</span>
        <span className="col-span-2 text-right">Rate</span>
        <span className="col-span-2 text-right">Amount</span>
        <span className="col-span-1" />
      </div>
      {items.map((item, idx) => (
        <div key={idx} className="grid grid-cols-12 gap-1 items-center">
          <Input className="col-span-5 h-8 text-sm" value={item.description} onChange={e => update(idx, 'description', e.target.value)} placeholder="Item description" />
          <Input className="col-span-2 h-8 text-sm text-right" type="number" min="1" value={item.qty} onChange={e => update(idx, 'qty', e.target.value)} />
          <Input className="col-span-2 h-8 text-sm text-right" type="number" min="0" value={item.rate} onChange={e => update(idx, 'rate', e.target.value)} />
          <div className="col-span-2 text-right text-sm font-medium text-foreground pr-1">
            {(item.qty * item.rate).toLocaleString()}
          </div>
          <button type="button" onClick={() => remove(idx)} className="col-span-1 flex justify-center text-muted-foreground hover:text-destructive">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      <div className="flex items-center gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={add} className="h-7 text-xs gap-1">
          <Plus className="h-3 w-3" />Add line item
        </Button>
        {products.length > 0 && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setShowCatalog(v => !v)} className="h-7 text-xs gap-1 text-primary">
            From catalog
          </Button>
        )}
      </div>
      {showCatalog && products.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-2 space-y-1 max-h-48 overflow-y-auto">
          {products.map((p: any) => (
            <button
              key={p.id}
              type="button"
              onClick={() => addFromProduct(p)}
              className="w-full text-left px-3 py-2 rounded-md hover:bg-muted/60 transition-colors flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{p.name}</p>
                {p.description && <p className="text-xs text-muted-foreground truncate">{p.description}</p>}
              </div>
              <p className="text-sm font-semibold text-foreground flex-shrink-0">
                {new Intl.NumberFormat('en-IN', { style: 'currency', currency: p.currency, maximumFractionDigits: 0 }).format(Number(p.price))}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Create / Edit dialog ─────────────────────────────────────────────────────

interface QuoteDialogProps { open: boolean; onClose: () => void; editQuote?: Quote | null; }

function QuoteDialog({ open, onClose, editQuote }: QuoteDialogProps) {
  const isEdit = !!editQuote;
  const { data: leadsData } = useLeads({ limit: 100 });
  const leads = leadsData?.leads ?? [];
  const createQuote = useCreateQuote();
  const updateQuote = useUpdateQuote();

  const [leadId,   setLeadId]   = useState(editQuote?.leadId ?? '');
  const [title,    setTitle]    = useState(editQuote?.title ?? '');
  const [items,    setItems]    = useState<QuoteItem[]>(editQuote ? (editQuote.items as QuoteItem[]) : [emptyItem()]);
  const [taxRate,  setTaxRate]  = useState(String(editQuote?.taxRate ?? '0'));
  const [currency, setCurrency] = useState(editQuote?.currency ?? 'INR');
  const [notes,    setNotes]    = useState(editQuote?.notes ?? '');
  const [error,    setError]    = useState('');

  const subtotal = items.reduce((s, i) => s + i.qty * i.rate, 0);
  const tax      = subtotal * (Number(taxRate) / 100);
  const total    = subtotal + tax;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!leadId) { setError('Please select a lead'); return; }
    if (items.some(i => !i.description.trim())) { setError('All items need a description'); return; }
    try {
      const payload = { leadId, title, items: items.map(i => ({ ...i, amount: i.qty * i.rate })), taxRate: Number(taxRate), currency, notes };
      if (isEdit) await updateQuote.mutateAsync({ id: editQuote!.id, ...payload });
      else await createQuote.mutateAsync(payload);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Failed to save quote');
    }
  }

  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{isEdit ? 'Edit quote' : 'New quote'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Lead *</Label>
              <Select value={leadId} onValueChange={setLeadId}>
                <SelectTrigger><SelectValue placeholder="Select lead" /></SelectTrigger>
                <SelectContent>
                  {leads.map((l: any) => (
                    <SelectItem key={l.id} value={l.id}>{l.firstName} {l.lastName} {l.company ? `(${l.company})` : ''}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qt-title">Quote title *</Label>
              <Input id="qt-title" value={title} onChange={e => setTitle(e.target.value)} placeholder="Web Design Proposal" required />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Line items *</Label>
            <LineItemEditor items={items} onChange={setItems} />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="qt-tax">Tax rate (%)</Label>
              <Input id="qt-tax" type="number" min="0" max="100" value={taxRate} onChange={e => setTaxRate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Currency</Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CURRENCIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1 pt-6 text-right text-sm">
              <div className="text-muted-foreground">Subtotal: <span className="text-foreground font-medium">{subtotal.toLocaleString()}</span></div>
              {Number(taxRate) > 0 && <div className="text-muted-foreground">Tax: <span className="text-foreground font-medium">{tax.toLocaleString()}</span></div>}
              <div className="font-semibold text-base">Total: {fmtCurrency(total, currency)}</div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="qt-notes">Notes (optional)</Label>
            <Textarea id="qt-notes" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Payment terms, validity, special conditions..." className="text-sm resize-none h-20" />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-3 pt-1">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={createQuote.isPending || updateQuote.isPending}>
              {(createQuote.isPending || updateQuote.isPending) ? 'Saving...' : isEdit ? 'Update quote' : 'Create quote'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function QuotesPage() {
  const router = useRouter();
  const { data: quotes = [], isLoading } = useQuotes();
  const { data: stats } = useQuoteStats();
  const deleteQuote     = useDeleteQuote();
  const sendQuote       = useSendQuote();
  const updateStatus    = useUpdateQuoteStatus();
  const createPaymentLink = useCreatePaymentLink();
  const [paymentLink, setPaymentLink] = useState<{ quoteId: string; url: string } | null>(null);

  const [showCreate, setShowCreate]   = useState(false);
  const [editQuote,  setEditQuote]    = useState<Quote | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = statusFilter === 'all' ? quotes : quotes.filter((q: Quote) => q.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Quotes & Invoices</h1>
          <p className="text-sm text-muted-foreground">Create and send professional quotes to your leads.</p>
        </div>
        <Button onClick={() => setShowCreate(true)}><Plus className="h-4 w-4 mr-2" />New quote</Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total quotes', value: stats?.total ?? 0 },
          { label: 'Sent', value: stats?.sent ?? 0 },
          { label: 'Accepted', value: stats?.accepted ?? 0 },
          { label: 'Accepted value', value: stats ? fmtCurrency(stats.acceptedValue, 'INR') : '—' },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-xl font-bold text-foreground mt-1">{value}</p>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1 border-b border-border">
        {['all', 'draft', 'sent', 'viewed', 'accepted', 'declined'].map(s => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={cn('px-3 py-2 text-sm font-medium border-b-2 -mb-px capitalize transition-colors',
              statusFilter === s ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Quote list */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {isLoading ? (
          <p className="px-6 py-8 text-sm text-muted-foreground">Loading...</p>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <FileText className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium text-foreground">No quotes yet</p>
            <p className="text-xs text-muted-foreground mt-1">Create your first quote to get started.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Quote</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Lead</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Status</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground">Total</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Created</th>
                <th className="px-4 py-3 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((quote: Quote) => (
                <tr key={quote.id} className="hover:bg-muted/20 transition-colors cursor-pointer" onClick={() => router.push(`/quotes/${quote.id}`)}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{quote.title}</p>
                    <p className="text-xs text-muted-foreground">#{quote.id.slice(-6).toUpperCase()}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-foreground">{quote.lead ? `${quote.lead.firstName} ${quote.lead.lastName}` : '—'}</p>
                    {quote.lead?.company && <p className="text-xs text-muted-foreground">{quote.lead.company}</p>}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={quote.status} /></td>
                  <td className="px-4 py-3 text-right font-semibold text-foreground">{fmtCurrency(Number(quote.total), quote.currency)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(quote.createdAt)}</td>
                  <td className="px-4 py-3">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setEditQuote(quote)}>Edit</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => printQuote(quote)}><Printer className="h-3.5 w-3.5 mr-2" />Print / PDF</DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => createPaymentLink.mutate(quote.id, {
                            onSuccess: (res) => {
                              if (res.configured && res.paymentUrl) {
                                setPaymentLink({ quoteId: quote.id, url: res.paymentUrl });
                              } else {
                                alert(res.message ?? 'Razorpay not configured');
                              }
                            },
                            onError: (err: any) => alert(err.response?.data?.error ?? 'Failed to create payment link'),
                          })}
                          disabled={createPaymentLink.isPending}
                        >
                          <Link2 className="h-3.5 w-3.5 mr-2" />Payment link
                        </DropdownMenuItem>
                        {quote.status === 'draft' && (
                          <DropdownMenuItem onClick={() => sendQuote.mutate(quote.id)} disabled={sendQuote.isPending}>
                            <Send className="h-3.5 w-3.5 mr-2" />Mark as sent
                          </DropdownMenuItem>
                        )}
                        {quote.status === 'sent' && (
                          <>
                            <DropdownMenuItem onClick={() => updateStatus.mutate({ id: quote.id, status: 'accepted' })}>
                              <CheckCircle className="h-3.5 w-3.5 mr-2 text-green-500" />Mark accepted
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => updateStatus.mutate({ id: quote.id, status: 'declined' })}>
                              <XCircle className="h-3.5 w-3.5 mr-2 text-red-500" />Mark declined
                            </DropdownMenuItem>
                          </>
                        )}
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => { if (confirm('Delete this quote?')) deleteQuote.mutate(quote.id); }}
                        >
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <QuoteDialog open={showCreate} onClose={() => setShowCreate(false)} />
      <QuoteDialog open={!!editQuote} onClose={() => setEditQuote(null)} editQuote={editQuote} />

      {/* Payment link dialog */}
      {paymentLink && (
        <Dialog open onOpenChange={() => setPaymentLink(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader><DialogTitle>Payment Link Created</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <p className="text-sm text-muted-foreground">Share this link with your client to collect payment:</p>
              <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2.5">
                <p className="flex-1 text-sm font-mono break-all text-foreground">{paymentLink.url}</p>
                <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(paymentLink.url); }}>Copy</Button>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setPaymentLink(null)}>Close</Button>
                <Button onClick={() => window.open(paymentLink.url, '_blank')}>Open link</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
