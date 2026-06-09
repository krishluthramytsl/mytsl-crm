'use client';

import { useState, useEffect, useRef } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCreateLead, useUpdateLead, useCheckDuplicate } from '@/hooks/useLeads';
import { useCustomFieldDefs, useLeadCustomFields, useSetLeadCustomFields } from '@/hooks/useCustomFields';
import { LeadStatus, LeadSource } from '@bd-crm/shared';
import type { Lead, CreateLeadRequest } from '@bd-crm/shared';
import { AlertTriangle, AlertCircle } from 'lucide-react';

interface LeadFormProps {
  open: boolean;
  onClose: () => void;
  lead?: Lead | null;
}

const emptyForm: CreateLeadRequest = {
  firstName: '', lastName: '', email: '', phone: '',
  company: '', title: '', industry: '', location: '', country: '',
  website: '', linkedinUrl: '', notes: '',
  source: LeadSource.MANUAL, status: LeadStatus.NEW, score: 0,
};

export function LeadForm({ open, onClose, lead }: LeadFormProps) {
  const [form, setForm] = useState<CreateLeadRequest>(emptyForm);
  const [duplicate, setDuplicate] = useState<{ isDuplicate: boolean; confidence: number; matchedLead?: { firstName: string; lastName: string; id: string } } | null>(null);
  const [confirmedDuplicate, setConfirmedDuplicate] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const createLead = useCreateLead();
  const updateLead = useUpdateLead(lead?.id ?? '');
  const checkDuplicate = useCheckDuplicate();
  const { data: fieldDefs = [] } = useCustomFieldDefs();
  const { data: existingCf } = useLeadCustomFields(lead?.id ?? '');
  const setLeadCf = useSetLeadCustomFields(lead?.id ?? '');
  const [customValues, setCustomValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (existingCf?.values) {
      const vals: Record<string, string> = {};
      for (const [k, v] of Object.entries(existingCf.values)) vals[k] = v ?? '';
      setCustomValues(vals);
    }
  }, [existingCf, open]);

  useEffect(() => {
    if (lead) {
      setForm({
        firstName: lead.firstName, lastName: lead.lastName,
        email: lead.email ?? '', phone: lead.phone ?? '',
        company: lead.company ?? '', title: lead.title ?? '',
        industry: lead.industry ?? '', location: lead.location ?? '',
        country: lead.country ?? '', website: lead.website ?? '',
        linkedinUrl: lead.linkedinUrl ?? '', notes: lead.notes ?? '',
        source: lead.source, status: lead.status, score: lead.score,
      });
    } else {
      setForm(emptyForm);
    }
    setDuplicate(null);
    setConfirmedDuplicate(false);
  }, [lead, open]);

  function set(field: keyof CreateLeadRequest, value: string | number) {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      // Only check duplicates on create mode
      if (!lead && (field === 'firstName' || field === 'lastName' || field === 'email' || field === 'phone')) {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
          const f = field === 'firstName' ? String(value) : next.firstName;
          const l = field === 'lastName'  ? String(value) : next.lastName;
          if (f.length >= 2 && l.length >= 2) {
            checkDuplicate.mutate(
              { firstName: f, lastName: l, email: next.email || undefined, phone: next.phone || undefined },
              { onSuccess: (res) => setDuplicate(res) }
            );
          }
        }, 600);
      }
      return next;
    });
    setConfirmedDuplicate(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (duplicate?.isDuplicate && duplicate.confidence >= 0.8 && !confirmedDuplicate) return;
    try {
      let savedId = lead?.id;
      if (lead) {
        await updateLead.mutateAsync(form);
      } else {
        const res: any = await createLead.mutateAsync(form);
        savedId = res?.id;
      }
      if (savedId && Object.keys(customValues).length > 0) {
        await setLeadCf.mutateAsync(customValues).catch(() => {});
      }
      onClose();
    } catch {}
  }

  const loading = createLead.isPending || updateLead.isPending;
  const error = createLead.error || updateLead.error;
  const isBlockedByDuplicate = !lead && duplicate?.isDuplicate && duplicate.confidence >= 0.8 && !confirmedDuplicate;

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-md flex flex-col p-0">
        {/* Header */}
        <SheetHeader className="px-6 py-4 border-b border-border flex-shrink-0">
          <SheetTitle>{lead ? 'Edit Lead' : 'Add Lead'}</SheetTitle>
        </SheetHeader>

        {/* Scrollable body + sticky footer */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="firstName">First name <span className="text-destructive">*</span></Label>
                <Input id="firstName" value={form.firstName} onChange={(e) => set('firstName', e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lastName">Last name <span className="text-destructive">*</span></Label>
                <Input id="lastName" value={form.lastName} onChange={(e) => set('lastName', e.target.value)} required />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="name@company.com" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+1 555 000 0000" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="company">Company</Label>
              <Input id="company" value={form.company} onChange={(e) => set('company', e.target.value)} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="title">Job title</Label>
                <Input id="title" value={form.title} onChange={(e) => set('title', e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="industry">Industry</Label>
                <Input id="industry" value={form.industry} onChange={(e) => set('industry', e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => set('status', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.values(LeadStatus).map((s) => (
                      <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Source</Label>
                <Select value={form.source} onValueChange={(v) => set('source', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.values(LeadSource).map((s) => (
                      <SelectItem key={s} value={s} className="capitalize">{s.replace('_', ' ')}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="location">City</Label>
                <Input id="location" value={form.location} onChange={(e) => set('location', e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="country">Country</Label>
                <Input id="country" value={form.country} onChange={(e) => set('country', e.target.value)} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="website">Website</Label>
              <Input id="website" value={form.website} onChange={(e) => set('website', e.target.value)} placeholder="https://company.com" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="linkedinUrl">LinkedIn URL</Label>
              <Input id="linkedinUrl" value={form.linkedinUrl} onChange={(e) => set('linkedinUrl', e.target.value)} placeholder="https://linkedin.com/in/..." />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={3} placeholder="Any relevant context..." />
            </div>

            {/* Duplicate warning */}
            {!lead && duplicate?.isDuplicate && (
              duplicate.confidence >= 0.8 ? (
                <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
                  <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="font-medium">Possible duplicate detected</p>
                    {duplicate.matchedLead && (
                      <p className="text-xs mt-0.5 opacity-90">Matches: {duplicate.matchedLead.firstName} {duplicate.matchedLead.lastName}</p>
                    )}
                    <button type="button" onClick={() => setConfirmedDuplicate(true)} className="mt-1.5 text-xs underline underline-offset-2 hover:opacity-80">
                      Create anyway
                    </button>
                  </div>
                </div>
              ) : duplicate.confidence >= 0.5 ? (
                <div className="flex items-start gap-2 rounded-lg border border-yellow-400/40 bg-yellow-50 dark:bg-yellow-900/20 px-3 py-2.5 text-sm text-yellow-700 dark:text-yellow-400">
                  <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium">Possible duplicate</p>
                    {duplicate.matchedLead && (
                      <p className="text-xs mt-0.5 opacity-90">Similar to: {duplicate.matchedLead.firstName} {duplicate.matchedLead.lastName}</p>
                    )}
                  </div>
                </div>
              ) : null
            )}

            {/* Custom fields */}
            {fieldDefs.length > 0 && (
              <div className="space-y-3 pt-1">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Custom Fields</p>
                {fieldDefs.map((f) => (
                  <div key={f.id} className="space-y-1.5">
                    <Label htmlFor={`cf-${f.name}`}>{f.label}{f.isRequired && <span className="text-destructive ml-1">*</span>}</Label>
                    {f.type === 'select' ? (
                      <select
                        id={`cf-${f.name}`}
                        value={customValues[f.name] ?? ''}
                        onChange={(e) => setCustomValues((p) => ({ ...p, [f.name]: e.target.value }))}
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        <option value="">Select…</option>
                        {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
                      </select>
                    ) : f.type === 'checkbox' ? (
                      <label className="flex items-center gap-2 cursor-pointer text-sm">
                        <input
                          type="checkbox"
                          checked={customValues[f.name] === 'true'}
                          onChange={(e) => setCustomValues((p) => ({ ...p, [f.name]: e.target.checked ? 'true' : 'false' }))}
                          className="rounded"
                        />
                        {f.label}
                      </label>
                    ) : (
                      <Input
                        id={`cf-${f.name}`}
                        type={f.type === 'date' ? 'date' : f.type === 'number' ? 'number' : 'text'}
                        value={customValues[f.name] ?? ''}
                        onChange={(e) => setCustomValues((p) => ({ ...p, [f.name]: e.target.value }))}
                        required={f.isRequired}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            {error && (
              <p className="text-sm text-destructive">
                {(error as any)?.response?.data?.error ?? 'Something went wrong'}
              </p>
            )}
          </div>

          {/* Sticky footer */}
          <div className="flex-shrink-0 px-6 py-4 border-t border-border flex items-center justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={loading || isBlockedByDuplicate}>
              {loading ? 'Saving...' : lead ? 'Save changes' : 'Add lead'}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
