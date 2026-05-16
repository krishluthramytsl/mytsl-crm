'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { LeadStatusBadge } from '@/components/leads/LeadStatusBadge';
import { LeadScore } from '@/components/leads/LeadScore';
import { LeadForm } from '@/components/leads/LeadForm';
import { useLead } from '@/hooks/useLeads';
import { formatDate } from '@/lib/utils';
import { ArrowLeft, Pencil, Mail, Phone, Globe, Linkedin, MapPin, Building2 } from 'lucide-react';

export default function LeadProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: lead, isLoading } = useLead(id);
  const [showEdit, setShowEdit] = useState(false);

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading...</div>;
  }

  if (!lead) {
    return (
      <div className="p-8 text-center space-y-3">
        <p className="text-muted-foreground">Lead not found</p>
        <Button variant="outline" onClick={() => router.push('/leads')}>Back to leads</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back + actions */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => router.push('/leads')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to leads
        </Button>
        <Button variant="outline" size="sm" onClick={() => setShowEdit(true)}>
          <Pencil className="h-4 w-4 mr-2" /> Edit
        </Button>
      </div>

      {/* Profile header */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center text-xl font-bold text-primary">
              {lead.firstName.charAt(0)}{lead.lastName.charAt(0)}
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">
                {lead.firstName} {lead.lastName}
              </h1>
              {lead.title && lead.company && (
                <p className="text-sm text-muted-foreground">{lead.title} at {lead.company}</p>
              )}
              <div className="flex items-center gap-2 mt-2">
                <LeadStatusBadge status={lead.status as any} />
                <LeadScore score={lead.score} showLabel size="sm" />
              </div>
            </div>
          </div>
        </div>

        {/* Contact info grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-border">
          {lead.email && (
            <div className="flex items-center gap-2 text-sm">
              <Mail className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <a href={`mailto:${lead.email}`} className="text-primary hover:underline truncate">{lead.email}</a>
            </div>
          )}
          {lead.phone && (
            <div className="flex items-center gap-2 text-sm">
              <Phone className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <a href={`tel:${lead.phone}`} className="hover:underline">{lead.phone}</a>
            </div>
          )}
          {lead.company && (
            <div className="flex items-center gap-2 text-sm">
              <Building2 className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <span>{lead.company}</span>
            </div>
          )}
          {lead.website && (
            <div className="flex items-center gap-2 text-sm">
              <Globe className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <a href={lead.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline truncate">{lead.website}</a>
            </div>
          )}
          {lead.linkedinUrl && (
            <div className="flex items-center gap-2 text-sm">
              <Linkedin className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <a href={lead.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">LinkedIn</a>
            </div>
          )}
          {(lead.location || lead.country) && (
            <div className="flex items-center gap-2 text-sm">
              <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <span>{[lead.location, lead.country].filter(Boolean).join(', ')}</span>
            </div>
          )}
        </div>

        {lead.notes && (
          <div className="mt-4 pt-4 border-t border-border">
            <p className="text-sm font-medium text-foreground mb-1">Notes</p>
            <p className="text-sm text-muted-foreground">{lead.notes}</p>
          </div>
        )}

        <div className="mt-4 pt-4 border-t border-border flex items-center gap-4 text-xs text-muted-foreground">
          <span>Source: <span className="capitalize">{lead.source.replace('_', ' ')}</span></span>
          <span>Added: {formatDate(lead.createdAt)}</span>
          {(lead as any).assignedUser && <span>Assigned to: {(lead as any).assignedUser.name}</span>}
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="activities">
        <TabsList>
          <TabsTrigger value="activities">Activities</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="deals">Deals</TabsTrigger>
          <TabsTrigger value="contacts">Contacts</TabsTrigger>
        </TabsList>

        <TabsContent value="activities" className="mt-4">
          <div className="rounded-xl border border-border bg-card p-6">
            {(lead as any).activities?.length > 0 ? (
              <div className="space-y-4">
                {(lead as any).activities.map((a: any) => (
                  <div key={a.id} className="flex gap-3">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-foreground">{a.subject}</p>
                      {a.body && <p className="text-sm text-muted-foreground mt-0.5">{a.body}</p>}
                      <p className="text-xs text-muted-foreground mt-1">{formatDate(a.createdAt)} · {a.user?.name}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-sm text-muted-foreground py-4">No activities yet</p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="tasks" className="mt-4">
          <div className="rounded-xl border border-border bg-card p-6">
            {(lead as any).tasks?.length > 0 ? (
              <div className="space-y-3">
                {(lead as any).tasks.map((t: any) => (
                  <div key={t.id} className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${t.priority === 'high' ? 'bg-red-500' : t.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'}`} />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">{t.title}</p>
                      {t.dueDate && <p className="text-xs text-muted-foreground">Due {formatDate(t.dueDate)}</p>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-sm text-muted-foreground py-4">No open tasks</p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="deals" className="mt-4">
          <div className="rounded-xl border border-border bg-card p-6">
            {(lead as any).deals?.length > 0 ? (
              <div className="space-y-3">
                {(lead as any).deals.map((d: any) => (
                  <div key={d.id} className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-foreground">{d.title}</p>
                      <p className="text-xs text-muted-foreground capitalize">{d.stage.replace('_', ' ')}</p>
                    </div>
                    <span className="text-sm font-semibold text-foreground">
                      {d.currency} {Number(d.value).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-sm text-muted-foreground py-4">No deals yet</p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="contacts" className="mt-4">
          <div className="rounded-xl border border-border bg-card p-6">
            {(lead as any).contacts?.length > 0 ? (
              <div className="space-y-3">
                {(lead as any).contacts.map((c: any) => (
                  <div key={c.id} className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
                      {c.firstName.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{c.firstName} {c.lastName}</p>
                      {c.email && <p className="text-xs text-muted-foreground">{c.email}</p>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-sm text-muted-foreground py-4">No contacts yet</p>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <LeadForm open={showEdit} lead={lead as any} onClose={() => setShowEdit(false)} />
    </div>
  );
}
