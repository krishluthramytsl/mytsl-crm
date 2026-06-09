'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useQuote, useSendQuote, useUpdateQuoteStatus, useDeleteQuote, useUpdateQuote, useCreatePaymentLink } from '@/hooks/useQuotes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatDate, formatRelativeTime, cn } from '@/lib/utils';
import {
  ArrowLeft, Send, Trash2, CheckCircle, XCircle, Building2,
  Receipt, User, ChevronRight, Printer, Pencil, Plus, Link2,
} from 'lucide-react';

const STATUS_CFG: Record<string, { label: string; className: string }> = {
  draft:    { label: 'Draft',    className: 'bg-gray-50 text-gray-600 border-gray-200' },
  sent:     { label: 'Sent',     className: 'bg-blue-50 text-blue-600 border-blue-200' },
  viewed:   { label: 'Viewed',   className: 'bg-yellow-50 text-yellow-600 border-yellow-200' },
  accepted: { label: 'Accepted', className: 'bg-green-50 text-green-600 border-green-200' },
  declined: { label: 'Declined', className: 'bg-red-50 text-red-600 border-red-200' },
  signed:   { label: 'Signed',   className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

function fmtCurrency(value: number, currency: string) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(value);
}

export default function QuoteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { data: quote, isLoading } = useQuote(id);
  const sendQuote    = useSendQuote();
  const updateStatus = useUpdateQuoteStatus();
  const deleteQuote  = useDeleteQuote();
  const updateQuote  = useUpdateQuote();
  const createPaymentLink = useCreatePaymentLink();
  const [showEdit,    setShowEdit]    = useState(false);
  const [editItems,   setEditItems]   = useState<any[]>([]);
  const [editTax,     setEditTax]     = useState('0');
  const [paymentLink, setPaymentLink] = useState<string | null>(null);

  function openEdit() {
    if (!quote) return;
    setEditItems((quote.items as any[]).map(i => ({ ...i })));
    setEditTax(String(quote.taxRate ?? 0));
    setShowEdit(true);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    await updateQuote.mutateAsync({ id, items: editItems.map(i => ({ ...i, amount: i.qty * i.rate })), taxRate: Number(editTax) });
    qc.invalidateQueries({ queryKey: ['quote', id] });
    setShowEdit(false);
  }

  function handlePrint() {
    if (!quote) return;
    const rows = (quote.items as any[]).map(i => {
      const unitPrice = i.unitPrice ?? i.rate ?? 0;
      const total = i.total ?? (i.qty * unitPrice);
      return `<tr><td>${i.name ?? i.description ?? ''}</td><td style="text-align:right">${i.qty ?? 1}</td><td style="text-align:right">${fmtCurrency(unitPrice, quote.currency ?? 'INR')}</td><td style="text-align:right">${fmtCurrency(total, quote.currency ?? 'INR')}</td></tr>`;
    }).join('');
    const leadName = quote.lead ? `${quote.lead.firstName} ${quote.lead.lastName}` : '';
    const html = `<!DOCTYPE html><html><head><title>Quote — ${quote.title}</title>
    <style>body{font-family:sans-serif;max-width:800px;margin:40px auto;padding:0 32px;color:#111}
    h1{font-size:22px;border-bottom:2px solid #6366f1;padding-bottom:8px}
    .meta{font-size:13px;color:#666;margin-bottom:24px}
    table{width:100%;border-collapse:collapse;margin-top:16px}
    th{text-align:left;padding:8px 12px;background:#f3f4f6;font-size:12px;text-transform:uppercase}
    td{padding:8px 12px;border-bottom:1px solid #e5e7eb;font-size:14px}
    .totals{margin-top:16px;text-align:right;font-size:14px}
    .total-row{font-size:16px;font-weight:700;border-top:2px solid #111;padding-top:8px}
    @media print{button{display:none}}</style></head><body>
    <h1>${quote.title}</h1>
    <div class="meta">Quote #${id.slice(-8).toUpperCase()} &nbsp;·&nbsp; ${leadName}${quote.lead?.company ? ` (${quote.lead.company})` : ''} &nbsp;·&nbsp; ${formatDate(quote.createdAt)}</div>
    <table><thead><tr><th>Item</th><th style="text-align:right">Qty</th><th style="text-align:right">Unit Price</th><th style="text-align:right">Total</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="totals">
      <div>Subtotal: ${fmtCurrency(Number(quote.total ?? 0) / (1 + (quote.taxRate ?? 0) / 100), quote.currency ?? 'INR')}</div>
      ${(quote.taxRate ?? 0) > 0 ? `<div>Tax (${quote.taxRate}%): ${fmtCurrency(Number(quote.total ?? 0) - Number(quote.total ?? 0) / (1 + (quote.taxRate ?? 0) / 100), quote.currency ?? 'INR')}</div>` : ''}
      <div class="total-row">Total: ${fmtCurrency(Number(quote.total ?? 0), quote.currency ?? 'INR')}</div>
    </div></body></html>`;
    const w = window.open('', '_blank')!;
    w.document.write(html);
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 300);
  }

  async function handlePaymentLink() {
    const result = await createPaymentLink.mutateAsync(id);
    if (result.configured && result.paymentUrl) setPaymentLink(result.paymentUrl);
    else alert(result.message ?? 'Razorpay not configured — add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env');
  }

  async function handleDelete() {
    if (!confirm('Delete this quote? This cannot be undone.')) return;
    await deleteQuote.mutateAsync(id);
    router.push('/quotes');
  }

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading…</div>;
  if (!quote) return (
    <div className="p-8 text-center space-y-3">
      <p className="text-muted-foreground">Quote not found</p>
      <Button variant="outline" onClick={() => router.push('/quotes')}>Back to quotes</Button>
    </div>
  );

  const cfg = STATUS_CFG[quote.status] ?? STATUS_CFG['draft']!;
  const items = (quote.items as any[]) ?? [];
  const subtotal = items.reduce((s: number, i: any) => s + (Number(i.total ?? 0) || Number(i.qty ?? 1) * Number(i.unitPrice ?? i.rate ?? 0)), 0);
  const tax = subtotal * ((quote.taxRate ?? 0) / 100);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => router.push('/quotes')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to quotes
        </Button>
        <div className="flex items-center gap-2 flex-wrap">
          <Button size="sm" variant="outline" onClick={handlePrint}><Printer className="h-3.5 w-3.5 mr-1.5" />Print / PDF</Button>
          <Button size="sm" variant="outline" onClick={openEdit}><Pencil className="h-3.5 w-3.5 mr-1.5" />Edit</Button>
          <Button size="sm" variant="outline" onClick={handlePaymentLink} disabled={createPaymentLink.isPending}><Link2 className="h-3.5 w-3.5 mr-1.5" />Payment link</Button>
          {quote.status === 'draft' && (
            <Button size="sm" onClick={() => sendQuote.mutate(id)} disabled={sendQuote.isPending}>
              <Send className="h-3.5 w-3.5 mr-1.5" /> {sendQuote.isPending ? 'Sending…' : 'Mark as sent'}
            </Button>
          )}
          {quote.status === 'sent' && (
            <>
              <Button size="sm" variant="outline" className="text-green-700 border-green-300" onClick={() => updateStatus.mutate({ id, status: 'accepted' })}>
                <CheckCircle className="h-3.5 w-3.5 mr-1.5" /> Accept
              </Button>
              <Button size="sm" variant="outline" className="text-red-600 border-red-300" onClick={() => updateStatus.mutate({ id, status: 'declined' })}>
                <XCircle className="h-3.5 w-3.5 mr-1.5" /> Decline
              </Button>
            </>
          )}
          <Button size="sm" variant="outline" className="text-destructive border-destructive/30" onClick={handleDelete}>
            <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete
          </Button>
        </div>
      </div>

      {/* Quote header */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-5">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
            <Receipt className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-foreground">{quote.title}</h1>
            <p className="text-sm text-muted-foreground mt-0.5">#{id.slice(-8).toUpperCase()}</p>
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              <Badge variant="outline" className={cn('text-xs', cfg.className)}>{cfg.label}</Badge>
              <span className="text-2xl font-bold text-foreground">{fmtCurrency(Number(quote.total ?? 0), quote.currency ?? 'INR')}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-border text-sm">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Created</p>
            <p className="font-medium">{formatDate(quote.createdAt)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Updated</p>
            <p className="font-medium">{formatRelativeTime(quote.updatedAt)}</p>
          </div>
          {quote.sentAt && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Sent</p>
              <p className="font-medium">{formatDate(quote.sentAt)}</p>
            </div>
          )}
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Currency</p>
            <p className="font-medium">{quote.currency ?? 'INR'}</p>
          </div>
        </div>

        {quote.notes && (
          <div className="pt-4 border-t border-border">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Notes</p>
            <p className="text-sm text-muted-foreground whitespace-pre-line">{quote.notes}</p>
          </div>
        )}
      </div>

      {/* Line items */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <p className="text-sm font-semibold text-foreground">Line Items</p>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-xs text-muted-foreground uppercase tracking-wide">
            <tr>
              <th className="px-5 py-2.5 text-left">Item</th>
              <th className="px-5 py-2.5 text-right w-20">Qty</th>
              <th className="px-5 py-2.5 text-right w-32">Unit price</th>
              <th className="px-5 py-2.5 text-right w-32">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((item: any, idx: number) => {
              const unitPrice = item.unitPrice ?? item.rate ?? 0;
              const total = item.total ?? (item.qty * unitPrice);
              return (
                <tr key={idx}>
                  <td className="px-5 py-3 font-medium text-foreground">{item.name ?? item.description ?? '—'}</td>
                  <td className="px-5 py-3 text-right text-muted-foreground">{item.qty ?? 1}</td>
                  <td className="px-5 py-3 text-right text-muted-foreground">{fmtCurrency(Number(unitPrice), quote.currency ?? 'INR')}</td>
                  <td className="px-5 py-3 text-right font-semibold">{fmtCurrency(Number(total), quote.currency ?? 'INR')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="px-5 py-4 border-t border-border space-y-1.5 bg-muted/20">
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Subtotal</span>
            <span>{fmtCurrency(subtotal, quote.currency ?? 'INR')}</span>
          </div>
          {(quote.taxRate ?? 0) > 0 && (
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Tax ({quote.taxRate}%)</span>
              <span>{fmtCurrency(tax, quote.currency ?? 'INR')}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-bold text-foreground pt-1.5 border-t border-border">
            <span>Total</span>
            <span>{fmtCurrency(Number(quote.total ?? subtotal + tax), quote.currency ?? 'INR')}</span>
          </div>
        </div>
      </div>

      {/* Linked lead */}
      {quote.lead && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border">
            <p className="text-sm font-semibold text-foreground flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" /> Linked Lead
            </p>
          </div>
          <div
            className="flex items-center gap-4 px-5 py-4 hover:bg-muted/30 cursor-pointer transition-colors"
            onClick={() => router.push(`/leads/${quote.lead!.id}`)}
          >
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary flex-shrink-0">
              {quote.lead.firstName?.charAt(0)}{quote.lead.lastName?.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">{quote.lead.firstName} {quote.lead.lastName}</p>
              {quote.lead.company && (
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <Building2 className="h-3 w-3" /> {quote.lead.company}
                </p>
              )}
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          </div>
        </div>
      )}

      {/* Payment link banner */}
      {paymentLink && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 flex items-center gap-4">
          <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
          <p className="flex-1 text-sm text-green-800 truncate">Payment link created: <a href={paymentLink} target="_blank" rel="noopener noreferrer" className="font-mono text-xs underline">{paymentLink}</a></p>
          <Button size="sm" variant="outline" className="border-green-300 flex-shrink-0" onClick={() => navigator.clipboard.writeText(paymentLink)}>Copy</Button>
        </div>
      )}

      {/* Edit items dialog */}
      <Dialog open={showEdit} onOpenChange={o => !o && setShowEdit(false)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Edit Quote Items</DialogTitle></DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4 pt-2">
            <div className="space-y-2">
              <div className="grid grid-cols-12 gap-1 text-xs text-muted-foreground font-medium px-1">
                <span className="col-span-6">Item</span><span className="col-span-2 text-right">Qty</span><span className="col-span-3 text-right">Rate</span>
              </div>
              {editItems.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-1 items-center">
                  <Input className="col-span-6 h-8 text-sm" value={item.name ?? item.description ?? ''} onChange={e => { const n=[...editItems]; n[idx]={...n[idx]!,name:e.target.value,description:e.target.value}; setEditItems(n); }} placeholder="Item name" />
                  <Input className="col-span-2 h-8 text-sm" type="number" min="1" value={item.qty ?? 1} onChange={e => { const n=[...editItems]; n[idx]={...n[idx]!,qty:Number(e.target.value)}; setEditItems(n); }} />
                  <Input className="col-span-3 h-8 text-sm" type="number" min="0" value={item.rate ?? item.unitPrice ?? 0} onChange={e => { const n=[...editItems]; n[idx]={...n[idx]!,rate:Number(e.target.value),unitPrice:Number(e.target.value)}; setEditItems(n); }} />
                  <button type="button" onClick={() => setEditItems(editItems.filter((_,i)=>i!==idx))} className="col-span-1 text-muted-foreground hover:text-destructive text-center">✕</button>
                </div>
              ))}
              <Button type="button" variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setEditItems([...editItems,{name:'',description:'',qty:1,rate:0,unitPrice:0,total:0}])}>
                <Plus className="h-3 w-3 mr-1" />Add item
              </Button>
            </div>
            <div className="flex items-center gap-3">
              <div className="space-y-1 flex-1">
                <label className="text-xs font-medium">Tax (%)</label>
                <Input type="number" min="0" max="100" value={editTax} onChange={e => setEditTax(e.target.value)} className="h-8" />
              </div>
              <div className="pt-5 text-right text-sm font-semibold">
                Total: {fmtCurrency(editItems.reduce((s,i)=>s+(i.qty??1)*(i.rate??i.unitPrice??0),0)*(1+Number(editTax)/100), quote.currency??'INR')}
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <Button type="button" variant="outline" onClick={() => setShowEdit(false)}>Cancel</Button>
              <Button type="submit" disabled={updateQuote.isPending}>{updateQuote.isPending ? 'Saving…' : 'Save changes'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
