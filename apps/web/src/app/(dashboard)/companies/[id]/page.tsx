'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useCompany } from '@/hooks/useCompanies';
import { LeadStatusBadge } from '@/components/leads/LeadStatusBadge';
import { LeadScore } from '@/components/leads/LeadScore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDate, formatRelativeTime, formatCurrency, cn } from '@/lib/utils';
import {
  ArrowLeft, Building2, Globe, MapPin, Users, Code2, TrendingUp,
  ExternalLink, Mail, Phone, Star, Activity, DollarSign, Briefcase,
  PhoneCall, MessageSquare, StickyNote, Calendar, ChevronRight,
} from 'lucide-react';

const STAGE_COLORS: Record<string, string> = {
  discovery:   'bg-indigo-50 text-indigo-700 border-indigo-200',
  proposal:    'bg-amber-50 text-amber-700 border-amber-200',
  negotiation: 'bg-purple-50 text-purple-700 border-purple-200',
  closed_won:  'bg-green-50 text-green-700 border-green-200',
  closed_lost: 'bg-red-50 text-red-600 border-red-200',
};

const ACT_ICON: Record<string, React.ReactNode> = {
  call:    <PhoneCall className="h-3.5 w-3.5" />,
  email:   <Mail className="h-3.5 w-3.5" />,
  meeting: <Calendar className="h-3.5 w-3.5" />,
  note:    <StickyNote className="h-3.5 w-3.5" />,
  sms:     <MessageSquare className="h-3.5 w-3.5" />,
};

const ACT_COLOR: Record<string, string> = {
  call:    'bg-blue-50 text-blue-600',
  email:   'bg-purple-50 text-purple-600',
  meeting: 'bg-green-50 text-green-600',
  note:    'bg-yellow-50 text-yellow-600',
  sms:     'bg-pink-50 text-pink-600',
};

export default function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: company, isLoading } = useCompany(id);

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading…</div>;
  if (!company) return (
    <div className="p-8 text-center space-y-3">
      <p className="text-muted-foreground">Company not found</p>
      <Button variant="outline" onClick={() => router.push('/companies')}>Back to companies</Button>
    </div>
  );

  const stats = (company as any).stats ?? {};
  const leads = (company as any).leads ?? [];
  const deals = (company as any).deals ?? [];
  const contacts = (company as any).contacts ?? [];
  const activities = (company as any).recentActivities ?? [];
  const activeDeals = deals.filter((d: any) => !['closed_won','closed_lost'].includes(d.stage));

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" onClick={() => router.push('/companies')}>
        <ArrowLeft className="h-4 w-4 mr-2" /> Back to companies
      </Button>

      {/* Header */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-5">
        <div className="flex items-start gap-4">
          <div className="h-14 w-14 rounded-xl bg-primary/10 flex items-center justify-center text-xl font-bold text-primary flex-shrink-0">
            {company.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-foreground">{company.name}</h1>
            {company.industry && <p className="text-sm text-muted-foreground mt-0.5">{company.industry}</p>}
            <div className="flex flex-wrap gap-2 mt-2">
              {company.size && <Badge variant="outline"><Users className="h-3 w-3 mr-1" />{company.size}</Badge>}
              {company.revenue && <Badge variant="outline"><DollarSign className="h-3 w-3 mr-1" />{company.revenue}</Badge>}
              {company.location && <span className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" />{company.location}</span>}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {company.website && (
              <a href={company.website} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm"><Globe className="h-3.5 w-3.5 mr-1.5" />Website<ExternalLink className="h-3 w-3 ml-1" /></Button>
              </a>
            )}
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-4 border-t border-border">
          {[
            { label: 'Leads',          value: stats.leadCount ?? 0,      color: 'text-primary' },
            { label: 'Contacts',       value: stats.contactCount ?? 0,   color: 'text-blue-600' },
            { label: 'Active Deals',   value: stats.activeDeals ?? 0,    color: 'text-amber-600' },
            { label: 'Pipeline Value', value: formatCurrency(stats.pipelineValue ?? 0, 'INR'), color: 'text-purple-600' },
            { label: 'Won Revenue',    value: formatCurrency(stats.wonRevenue ?? 0, 'INR'),    color: 'text-green-600' },
          ].map(s => (
            <div key={s.label} className="text-center p-3 rounded-lg bg-muted/30">
              <p className={cn('text-lg font-bold', s.color)}>{s.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Tech stack */}
        {company.techStack?.length > 0 && (
          <div className="pt-4 border-t border-border">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Code2 className="h-3.5 w-3.5" /> Tech Stack
            </p>
            <div className="flex flex-wrap gap-1.5">
              {company.techStack.map((t: string) => (
                <span key={t} className="px-2 py-0.5 rounded text-xs bg-muted text-muted-foreground border border-border">{t}</span>
              ))}
            </div>
          </div>
        )}
        <p className="text-xs text-muted-foreground border-t border-border pt-3">Added {formatDate(company.createdAt)}</p>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="leads">
        <TabsList className="flex-wrap">
          <TabsTrigger value="leads">Leads ({leads.length})</TabsTrigger>
          <TabsTrigger value="deals">Deals ({deals.length})</TabsTrigger>
          <TabsTrigger value="contacts">Contacts ({contacts.length})</TabsTrigger>
          <TabsTrigger value="activity">Activity ({activities.length})</TabsTrigger>
        </TabsList>

        {/* Leads */}
        <TabsContent value="leads" className="mt-4">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <p className="text-sm font-semibold">Leads</p>
              <Button size="sm" variant="outline" onClick={() => router.push(`/leads?search=${encodeURIComponent(company.name)}`)}>
                Open in Leads
              </Button>
            </div>
            {leads.length === 0 ? <p className="text-center text-sm text-muted-foreground py-10">No leads</p> : (
              <div className="divide-y divide-border">
                {leads.map((lead: any) => (
                  <div key={lead.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/30 cursor-pointer transition-colors" onClick={() => router.push(`/leads/${lead.id}`)}>
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary flex-shrink-0">
                      {lead.firstName?.charAt(0)}{lead.lastName?.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{lead.firstName} {lead.lastName}</p>
                      {lead.title && <p className="text-xs text-muted-foreground">{lead.title}</p>}
                    </div>
                    <LeadStatusBadge status={lead.status} />
                    <LeadScore score={lead.score} size="sm" />
                    <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Deals */}
        <TabsContent value="deals" className="mt-4">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <p className="text-sm font-semibold">Deals</p>
              {activeDeals.length > 0 && (
                <span className="text-xs text-muted-foreground">{activeDeals.length} active · {formatCurrency(activeDeals.reduce((s: number, d: any) => s + Number(d.value), 0), 'INR')} pipeline</span>
              )}
            </div>
            {deals.length === 0 ? <p className="text-center text-sm text-muted-foreground py-10">No deals</p> : (
              <div className="divide-y divide-border">
                {deals.map((d: any) => (
                  <div key={d.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/30 cursor-pointer transition-colors" onClick={() => router.push(`/pipeline/${d.id}`)}>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{d.title}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(d.updatedAt)}</p>
                    </div>
                    <Badge variant="outline" className={cn('text-xs capitalize', STAGE_COLORS[d.stage])}>{d.stage.replace('_',' ')}</Badge>
                    <p className="text-sm font-semibold text-foreground flex-shrink-0">{formatCurrency(Number(d.value), d.currency ?? 'INR')}</p>
                    <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Contacts */}
        <TabsContent value="contacts" className="mt-4">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border">
              <p className="text-sm font-semibold">Contacts</p>
            </div>
            {contacts.length === 0 ? <p className="text-center text-sm text-muted-foreground py-10">No contacts</p> : (
              <div className="divide-y divide-border">
                {contacts.map((c: any) => (
                  <div key={c.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/30 cursor-pointer transition-colors" onClick={() => router.push(`/contacts/${c.id}`)}>
                    <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-xs font-semibold text-muted-foreground flex-shrink-0">
                      {c.firstName?.charAt(0)}{c.lastName?.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{c.firstName} {c.lastName}</p>
                        {c.isPrimary && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200 flex items-center gap-0.5"><Star className="h-2.5 w-2.5" />Primary</span>}
                      </div>
                      {c.title && <p className="text-xs text-muted-foreground">{c.title}</p>}
                    </div>
                    {c.email && <p className="text-xs text-muted-foreground hidden sm:block">{c.email}</p>}
                    {c.phone && <p className="text-xs text-muted-foreground hidden md:block">{c.phone}</p>}
                    <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Activity */}
        <TabsContent value="activity" className="mt-4">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border">
              <p className="text-sm font-semibold">Recent Activity</p>
            </div>
            {activities.length === 0 ? <p className="text-center text-sm text-muted-foreground py-10">No activities yet</p> : (
              <div className="divide-y divide-border">
                {activities.map((a: any) => (
                  <div key={a.id} className="flex gap-3 px-5 py-3.5">
                    <div className={cn('h-7 w-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5', ACT_COLOR[a.type] ?? 'bg-muted text-muted-foreground')}>
                      {ACT_ICON[a.type] ?? <Activity className="h-3.5 w-3.5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium">{a.subject}</p>
                        <Badge variant="outline" className="text-xs capitalize">{a.type}</Badge>
                      </div>
                      {a.body && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{a.body}</p>}
                      <p className="text-xs text-muted-foreground mt-1">
                        {a.leadName && <span className="text-primary cursor-pointer hover:underline" onClick={() => {}}>{a.leadName} · </span>}
                        {formatRelativeTime(a.createdAt)} {a.user?.name && `· ${a.user.name}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
