'use client';

import { useState, useEffect } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCreateLead, useUpdateLead } from '@/hooks/useLeads';
import { LeadStatus, LeadSource } from '@bd-crm/shared';
import type { Lead, CreateLeadRequest } from '@bd-crm/shared';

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
  const createLead = useCreateLead();
  const updateLead = useUpdateLead(lead?.id ?? '');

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
  }, [lead, open]);

  function set(field: keyof CreateLeadRequest, value: string | number) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (lead) {
        await updateLead.mutateAsync(form);
      } else {
        await createLead.mutateAsync(form);
      }
      onClose();
    } catch {}
  }

  const loading = createLead.isPending || updateLead.isPending;
  const error = createLead.error || updateLead.error;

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

            {error && (
              <p className="text-sm text-destructive">
                {(error as any)?.response?.data?.error ?? 'Something went wrong'}
              </p>
            )}
          </div>

          {/* Sticky footer */}
          <div className="flex-shrink-0 px-6 py-4 border-t border-border flex items-center justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : lead ? 'Save changes' : 'Add lead'}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
