'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LeadStatusBadge } from '@/components/leads/LeadStatusBadge';
import { LeadScore } from '@/components/leads/LeadScore';
import { formatDate, formatRelativeTime, formatCurrency, cn } from '@/lib/utils';
import {
  ArrowLeft, Mail, Phone, Building2, Star, ExternalLink, Pencil,
  Activity, PhoneCall, MessageSquare, StickyNote, Calendar, TrendingUp,
  Users, ChevronRight, CheckCircle2, Circle,
} from 'lucide-react';

function useContact(id: string) {
  return useQuery({
    queryKey: ['contact', id],
    queryFn: async () => { const { data } = await api.get(`/contacts/${id}`); return data as any; },
    enabled: !!id,
  });
}

const ACT_ICON: Record<string, React.ReactNode> = {
  call: <PhoneCall className="h-3.5 w-3.5" />, email: <Mail className="h-3.5 w-3.5" />,
  meeting: <Calendar className="h-3.5 w-3.5" />, note: <StickyNote className="h-3.5 w-3.5" />,
  sms: <MessageSquare className="h-3.5 w-3.5" />,
};
const ACT_COLOR: Record<string, string> = {
  call: 'bg-blue-50 text-blue-600', email: 'bg-purple-50 text-purple-600',
  meeting: 'bg-green-50 text-green-600', note: 'bg-yellow-50 text-yellow-600',
  sms: 'bg-pink-50 text-pink-600',
};

export default function ContactDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { data: contact, isLoading } = useContact(id);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<any>(null);

  const updateContact = useMutation({
    mutationFn: async (body: any) => { const { data } = await api.put(`/contacts/${id}`, body); return data; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['contact', id] }); setShowEdit(false); },
  });

  function openEdit() {
    if (!contact) return;
    setEditForm({ firstName: contact.firstName, lastName: contact.lastName, email: contact.email ?? '', phone: contact.phone ?? '', title: contact.title ?? '' });
    setShowEdit(true);
  }

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading…</div>;
  if (!contact) return (
    <div className="p-8 text-center space-y-3">
      <p className="text-muted-foreground">Contact not found</p>
      <Button variant="outline" onClick={() => router.push('/contacts')}>Back to contacts</Button>
    </div>
  );

  const lead = contact.lead;
  const activities = lead?.activities ?? [];
  const deals = lead?.deals ?? [];
  const relatedContacts = (lead?.contacts ?? []).filter((c: any) => c.id !== id);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => router.push('/contacts')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to contacts
        </Button>
        <Button variant="outline" size="sm" onClick={openEdit}>
          <Pencil className="h-3.5 w-3.5 mr-1.5" /> Edit contact
        </Button>
      </div>

      {/* Profile card */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-5">
        <div className="flex items-start gap-4">
          <div className="h-14 w-14 rounded-full bg-muted flex items-center justify-center text-xl font-bold text-muted-foreground flex-shrink-0">
            {contact.firstName?.charAt(0)}{contact.lastName?.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-foreground">{contact.firstName} {contact.lastName}</h1>
              {contact.isPrimary && (
                <span className="inline-flex items-center gap-0.5 text-xs font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200">
                  <Star className="h-3 w-3" /> Primary
                </span>
              )}
            </div>
            {contact.title && <p className="text-sm text-muted-foreground mt-0.5">{contact.title}</p>}
            {lead?.company && <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1"><Building2 className="h-3 w-3" />{lead.company}</p>}
          </div>
        </div>

        {/* Contact info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-border">
          {contact.email ? (
            <a href={`mailto:${contact.email}`} className="flex items-center gap-2.5 text-sm text-primary hover:underline group">
              <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Mail className="h-4 w-4 text-primary" />
              </div>
              <span className="truncate">{contact.email}</span>
            </a>
          ) : (
            <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
              <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0"><Mail className="h-4 w-4" /></div>
              <span>No email</span>
            </div>
          )}
          {contact.phone ? (
            <a href={`tel:${contact.phone}`} className="flex items-center gap-2.5 text-sm hover:underline">
              <div className="h-8 w-8 rounded-lg bg-green-50 flex items-center justify-center flex-shrink-0">
                <Phone className="h-4 w-4 text-green-600" />
              </div>
              <span>{contact.phone}</span>
            </a>
          ) : (
            <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
              <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0"><Phone className="h-4 w-4" /></div>
              <span>No phone</span>
            </div>
          )}
        </div>

        <p className="text-xs text-muted-foreground border-t border-border pt-3">Added {formatDate(contact.createdAt)}</p>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="lead">
        <TabsList>
          <TabsTrigger value="lead">Lead</TabsTrigger>
          <TabsTrigger value="activity">Activity ({activities.length})</TabsTrigger>
          <TabsTrigger value="deals">Deals ({deals.length})</TabsTrigger>
          <TabsTrigger value="related">Related Contacts ({relatedContacts.length})</TabsTrigger>
        </TabsList>

        {/* Linked lead */}
        <TabsContent value="lead" className="mt-4">
          {lead ? (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="px-5 py-4 border-b border-border"><p className="text-sm font-semibold">Linked Lead</p></div>
              <div className="flex items-center gap-4 px-5 py-4 hover:bg-muted/30 cursor-pointer transition-colors" onClick={() => router.push(`/leads/${lead.id}`)}>
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary flex-shrink-0">
                  {lead.firstName?.charAt(0)}{lead.lastName?.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold">{lead.firstName} {lead.lastName}</p>
                  {lead.company && <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5"><Building2 className="h-3 w-3" />{lead.company}</p>}
                  {lead.email && <p className="text-xs text-muted-foreground">{lead.email}</p>}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <LeadStatusBadge status={lead.status} />
                  <LeadScore score={lead.score} size="sm" />
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>
            </div>
          ) : <p className="text-center text-sm text-muted-foreground py-8">No linked lead</p>}
        </TabsContent>

        {/* Activities */}
        <TabsContent value="activity" className="mt-4">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border"><p className="text-sm font-semibold">Activity from linked lead</p></div>
            {activities.length === 0 ? <p className="text-center text-sm text-muted-foreground py-10">No activities</p> : (
              <div className="divide-y divide-border">
                {activities.map((a: any) => (
                  <div key={a.id} className="flex gap-3 px-5 py-3.5">
                    <div className={cn('h-7 w-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5', ACT_COLOR[a.type] ?? 'bg-muted text-muted-foreground')}>
                      {ACT_ICON[a.type] ?? <Activity className="h-3.5 w-3.5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2"><p className="text-sm font-medium">{a.subject}</p><Badge variant="outline" className="text-xs capitalize">{a.type}</Badge></div>
                      {a.body && <p className="text-xs text-muted-foreground mt-0.5">{a.body}</p>}
                      <p className="text-xs text-muted-foreground mt-1">{formatRelativeTime(a.createdAt)}{a.user?.name && ` · ${a.user.name}`}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Deals */}
        <TabsContent value="deals" className="mt-4">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border"><p className="text-sm font-semibold">Deals from linked lead</p></div>
            {deals.length === 0 ? <p className="text-center text-sm text-muted-foreground py-10">No deals</p> : (
              <div className="divide-y divide-border">
                {deals.map((d: any) => (
                  <div key={d.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/30 cursor-pointer transition-colors" onClick={() => router.push(`/pipeline/${d.id}`)}>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{d.title}</p>
                      <p className="text-xs text-muted-foreground capitalize">{d.stage.replace('_',' ')} · {formatDate(d.updatedAt)}</p>
                    </div>
                    <p className="text-sm font-semibold">{formatCurrency(Number(d.value), d.currency ?? 'INR')}</p>
                    <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Related contacts */}
        <TabsContent value="related" className="mt-4">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border"><p className="text-sm font-semibold">Other contacts from same lead</p></div>
            {relatedContacts.length === 0 ? <p className="text-center text-sm text-muted-foreground py-10">No other contacts</p> : (
              <div className="divide-y divide-border">
                {relatedContacts.map((c: any) => (
                  <div key={c.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/30 cursor-pointer transition-colors" onClick={() => router.push(`/contacts/${c.id}`)}>
                    <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-xs font-semibold text-muted-foreground flex-shrink-0">
                      {c.firstName?.charAt(0)}{c.lastName?.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{c.firstName} {c.lastName}</p>
                        {c.isPrimary && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200"><Star className="h-2.5 w-2.5 inline" /> Primary</span>}
                      </div>
                      {c.title && <p className="text-xs text-muted-foreground">{c.title}</p>}
                    </div>
                    {c.email && <p className="text-xs text-muted-foreground hidden sm:block">{c.email}</p>}
                    <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit modal */}
      <Dialog open={showEdit} onOpenChange={o => !o && setShowEdit(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Edit Contact</DialogTitle></DialogHeader>
          {editForm && (
            <form onSubmit={e => { e.preventDefault(); updateContact.mutate(editForm); }} className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>First name *</Label>
                  <Input value={editForm.firstName} onChange={e => setEditForm((p: any) => ({ ...p, firstName: e.target.value }))} required />
                </div>
                <div className="space-y-1.5">
                  <Label>Last name *</Label>
                  <Input value={editForm.lastName} onChange={e => setEditForm((p: any) => ({ ...p, lastName: e.target.value }))} required />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Job title</Label>
                <Input value={editForm.title} onChange={e => setEditForm((p: any) => ({ ...p, title: e.target.value }))} placeholder="e.g. VP Engineering" />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input type="email" value={editForm.email} onChange={e => setEditForm((p: any) => ({ ...p, email: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input value={editForm.phone} onChange={e => setEditForm((p: any) => ({ ...p, phone: e.target.value }))} />
              </div>
              <div className="flex justify-end gap-3 pt-1">
                <Button type="button" variant="outline" onClick={() => setShowEdit(false)}>Cancel</Button>
                <Button type="submit" disabled={updateContact.isPending}>{updateContact.isPending ? 'Saving…' : 'Save changes'}</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
