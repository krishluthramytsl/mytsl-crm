'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AttachmentsTab } from '@/components/attachments/AttachmentsTab';
import { LeadStatusBadge } from '@/components/leads/LeadStatusBadge';
import { LeadStatus } from '@bd-crm/shared';
import { LeadScore } from '@/components/leads/LeadScore';
import { LeadForm } from '@/components/leads/LeadForm';
import { useLead, useUpdateLead } from '@/hooks/useLeads';
import { useProfile, useTeamMembers } from '@/hooks/useSettings';
import { useCreateTask, useCompleteTask } from '@/hooks/useTasks';
import { useQuotes, useCreateQuote, useSendQuote, useDeleteQuote, useUpdateQuoteStatus, Quote, QuoteItem } from '@/hooks/useQuotes';
import { useSignatures, useCreateSignature, useSendSignature, useDeleteSignature } from '@/hooks/useSignatures';
import { formatDate, formatRelativeTime, formatCurrency, cn } from '@/lib/utils';
import api from '@/lib/api';
import {
  ArrowLeft, Pencil, Mail, Phone, Globe, Linkedin, MapPin, Building2,
  Plus, CheckCircle2, Circle, FileText, Loader2, Receipt, PenLine, Send,
  Copy, MoreHorizontal, Trash2, CheckCircle, XCircle, Sparkles, Phone as PhoneIcon,
  MessageSquare, Calendar, StickyNote, Eye, MousePointerClick, Clock, Printer,
  TrendingUp, Users, Zap, ChevronDown, PhoneCall,
} from 'lucide-react';

const PRIORITY_BADGE: Record<string, string> = {
  high:   'text-red-700 border-red-200 bg-red-50',
  medium: 'text-yellow-700 border-yellow-200 bg-yellow-50',
  low:    'text-green-700 border-green-200 bg-green-50',
};

const QUOTE_STATUS: Record<string, { label: string; className: string }> = {
  draft:    { label: 'Draft',    className: 'bg-gray-50 text-gray-600 border-gray-200' },
  sent:     { label: 'Sent',     className: 'bg-blue-50 text-blue-600 border-blue-200' },
  viewed:   { label: 'Viewed',   className: 'bg-yellow-50 text-yellow-600 border-yellow-200' },
  accepted: { label: 'Accepted', className: 'bg-green-50 text-green-600 border-green-200' },
  declined: { label: 'Declined', className: 'bg-red-50 text-red-600 border-red-200' },
};

const SIG_STATUS: Record<string, { label: string; className: string }> = {
  draft:    { label: 'Draft',    className: 'bg-gray-50 text-gray-600 border-gray-200' },
  sent:     { label: 'Sent',     className: 'bg-blue-50 text-blue-600 border-blue-200' },
  viewed:   { label: 'Viewed',   className: 'bg-yellow-50 text-yellow-600 border-yellow-200' },
  signed:   { label: 'Signed',   className: 'bg-green-50 text-green-600 border-green-200' },
  declined: { label: 'Declined', className: 'bg-red-50 text-red-600 border-red-200' },
};

const EMAIL_STATUS: Record<string, string> = {
  queued:    'bg-gray-50 text-gray-600 border-gray-200',
  sent:      'bg-green-50 text-green-700 border-green-200',
  failed:    'bg-red-50 text-red-700 border-red-200',
  bounced:   'bg-orange-50 text-orange-700 border-orange-200',
  delivered: 'bg-blue-50 text-blue-600 border-blue-200',
};

const ACTIVITY_ICON: Record<string, React.ReactNode> = {
  call:    <PhoneIcon className="h-3.5 w-3.5" />,
  email:   <Mail className="h-3.5 w-3.5" />,
  meeting: <Calendar className="h-3.5 w-3.5" />,
  note:    <StickyNote className="h-3.5 w-3.5" />,
  sms:     <MessageSquare className="h-3.5 w-3.5" />,
};

const ACTIVITY_COLOR: Record<string, string> = {
  call:    'bg-blue-50 text-blue-600',
  email:   'bg-purple-50 text-purple-600',
  meeting: 'bg-green-50 text-green-600',
  note:    'bg-yellow-50 text-yellow-600',
  sms:     'bg-pink-50 text-pink-600',
};


// ── Proposal Dialog ────────────────────────────────────────────────────────────

function ProposalDialog({ data, onClose }: { data: { sections: { title: string; content: string }[]; meta: any }; onClose: () => void }) {
  function handlePrint() {
    const html = `
      <!DOCTYPE html><html><head><title>Proposal — ${data.meta?.company ?? ''}</title>
      <style>
        body { font-family: Georgia, serif; max-width: 800px; margin: 40px auto; padding: 0 32px; color: #111; line-height: 1.7; }
        h1 { font-size: 26px; border-bottom: 2px solid #6366f1; padding-bottom: 8px; color: #1e1b4b; }
        h2 { font-size: 18px; color: #4338ca; margin-top: 32px; }
        p { margin: 8px 0; }
        .meta { font-size: 13px; color: #666; margin-bottom: 32px; }
        @media print { body { margin: 20px; } }
      </style></head><body>
      <h1>Business Proposal</h1>
      <div class="meta">
        Prepared for: <strong>${data.meta?.company ?? ''}</strong> &nbsp;|&nbsp;
        Prepared by: ${data.meta?.preparedBy ?? ''} &nbsp;|&nbsp;
        Date: ${data.meta?.date ?? ''}
      </div>
      ${data.sections.map((s) => `<h2>${s.title}</h2><p>${s.content.replace(/\n/g, '</p><p>')}</p>`).join('\n')}
      </body></html>`;
    const w = window.open('', '_blank')!;
    w.document.write(html);
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 300);
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-center justify-between pr-8">
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              Proposal — {data.meta?.company ?? 'Lead'}
            </DialogTitle>
            <Button size="sm" variant="outline" onClick={handlePrint}>
              <Printer className="h-3.5 w-3.5 mr-1" /> Print / Save PDF
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">Prepared by {data.meta?.preparedBy} · {data.meta?.date}</p>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto space-y-5 pt-2">
          {data.sections.map((s, i) => (
            <div key={i} className="space-y-1.5">
              <p className="text-sm font-semibold text-foreground border-b border-border pb-1">{s.title}</p>
              <p className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed">{s.content}</p>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function LeadProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: lead, isLoading } = useLead(id);

  // UI state
  const [showEdit,         setShowEdit]         = useState(false);
  const [showAddTask,      setShowAddTask]       = useState(false);
  const [showLogActivity,  setShowLogActivity]   = useState(false);
  const [showNewQuote,     setShowNewQuote]      = useState(false);
  const [showNewSig,       setShowNewSig]        = useState(false);
  const [showCompleted,    setShowCompleted]     = useState(false);
  const [sentSigLink,      setSentSigLink]       = useState<string | null>(null);
  const [proposalData,     setProposalData]      = useState<any>(null);
  const [proposalError,    setProposalError]     = useState('');
  const [generatingProposal, setGeneratingProposal] = useState(false);
  const [enriching,        setEnriching]         = useState(false);
  const [enrichResult,     setEnrichResult]      = useState<any>(null);
  const [enrichError,      setEnrichError]       = useState('');
  const [visited,          setVisited]           = useState(() => new Set(['activities']));
  const [tagInput,        setTagInput]          = useState('');
  const [showWhatsApp,    setShowWhatsApp]      = useState(false);
  const [waMessage,       setWaMessage]         = useState('');
  const [waSending,       setWaSending]         = useState(false);
  const [waError,         setWaError]           = useState('');
  const [calling,         setCalling]           = useState(false);
  const [callMsg,         setCallMsg]           = useState('');

  // Forms
  const [taskForm,     setTaskForm]     = useState({ title: '', dueDate: '', priority: 'medium' });
  const [activityForm, setActivityForm] = useState({ type: 'call', subject: '', body: '', outcome: '' });
  const [sigForm,      setSigForm]      = useState({ title: '', signerName: '', signerEmail: '' });
  const [newQuoteItems, setNewQuoteItems] = useState<QuoteItem[]>([{ description: '', qty: 1, rate: 0, amount: 0 }]);
  const [newQuoteTitle, setNewQuoteTitle] = useState('');
  const [newQuoteTax,   setNewQuoteTax]   = useState('0');

  // Hooks
  const updateLead   = useUpdateLead(id);
  const { data: me } = useProfile();
  const { data: teamMembers = [] } = useTeamMembers();
  const canAssign = me?.role === 'admin' || me?.role === 'manager';

  async function handleAddTag(tag: string) {
    const t = tag.trim().toLowerCase();
    if (!t || (lead?.tags ?? []).includes(t)) return;
    await updateLead.mutateAsync({ tags: [...(lead?.tags ?? []), t] });
    queryClient.invalidateQueries({ queryKey: ['leads', id] });
  }

  async function handleRemoveTag(tag: string) {
    await updateLead.mutateAsync({ tags: (lead?.tags ?? []).filter((x: string) => x !== tag) });
    queryClient.invalidateQueries({ queryKey: ['leads', id] });
  }

  async function handleAssign(userId: string) {
    await api.put(`/leads/${id}/assign`, { assignedTo: userId });
    queryClient.invalidateQueries({ queryKey: ['leads', id] });
  }

  const createTask   = useCreateTask();
  const completeTask = useCompleteTask();
  const { data: quotes = [] }     = useQuotes(id);
  const { data: signatures = [] } = useSignatures(id);
  const createQuote  = useCreateQuote();
  const sendQuote    = useSendQuote();
  const deleteQuote  = useDeleteQuote();
  const updateStatus = useUpdateQuoteStatus();
  const createSig    = useCreateSignature();
  const sendSig      = useSendSignature();
  const deleteSig    = useDeleteSignature();

  async function handleGenerateProposal() {
    if (!lead) return;
    setGeneratingProposal(true);
    setProposalError('');
    try {
      const { data } = await api.post(`/ai/leads/${id}/proposal`);
      setProposalData(data);
    } catch (err: any) {
      const raw = err.response?.data?.error ?? '';
      setProposalError(raw.includes('GEMINI_API_KEY')
        ? 'AI proposals require a GEMINI_API_KEY on the server.'
        : (raw || 'Failed to generate proposal'));
    } finally {
      setGeneratingProposal(false);
    }
  }

  async function handleEnrich() {
    if (!lead) return;
    setEnriching(true);
    setEnrichError('');
    setEnrichResult(null);
    try {
      const { data } = await api.post(`/ai/leads/${id}/enrich`);
      setEnrichResult(data.enrichment);
      queryClient.invalidateQueries({ queryKey: ['leads', id] });
    } catch (err: any) {
      const raw = err.response?.data?.error ?? '';
      setEnrichError(raw.includes('GEMINI_API_KEY')
        ? 'AI enrichment requires a GEMINI_API_KEY on the server. Add it to your environment variables to enable this feature.'
        : (raw || 'Enrichment failed'));
    } finally {
      setEnriching(false);
    }
  }

  async function handleSendWhatsApp(e: React.FormEvent) {
    e.preventDefault();
    if (!waMessage.trim()) return;
    setWaSending(true); setWaError('');
    try {
      await api.post('/whatsapp/send', { leadId: id, message: waMessage.trim() });
      queryClient.invalidateQueries({ queryKey: ['leads', id] });
      setShowWhatsApp(false);
      setWaMessage('');
    } catch (err: any) {
      const raw = err.response?.data?.error ?? '';
      setWaError(raw.includes('TWILIO') ? 'WhatsApp requires Twilio credentials on the server.' : (raw || 'Failed to send message'));
    } finally { setWaSending(false); }
  }

  async function handleStartCall() {
    setCalling(true); setCallMsg('');
    try {
      await api.post('/voice/calls', { leadId: id });
      setCallMsg('AI call initiated — check activity log for updates.');
      queryClient.invalidateQueries({ queryKey: ['leads', id] });
    } catch (err: any) {
      const raw = err.response?.data?.error ?? '';
      setCallMsg(raw.includes('VAPI') ? 'AI calling requires a VAPI_API_KEY on the server.' : (raw || 'Failed to start call'));
    } finally { setCalling(false); }
  }

  async function handleLogActivity(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post('/activities', { leadId: id, ...activityForm });
      queryClient.invalidateQueries({ queryKey: ['leads', id] });
      setShowLogActivity(false);
      setActivityForm({ type: 'call', subject: '', body: '', outcome: '' });
    } catch {}
  }

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    if (!lead) return;
    try {
      await createTask.mutateAsync({ leadId: lead.id, title: taskForm.title, ...(taskForm.dueDate ? { dueDate: taskForm.dueDate } : {}), priority: taskForm.priority });
      setShowAddTask(false);
      setTaskForm({ title: '', dueDate: '', priority: 'medium' });
    } catch {}
  }

  async function handleCreateQuote(e: React.FormEvent) {
    e.preventDefault();
    if (!lead) return;
    await createQuote.mutateAsync({ leadId: lead.id, title: newQuoteTitle, items: newQuoteItems.map(i => ({ ...i, amount: i.qty * i.rate })), taxRate: Number(newQuoteTax) });
    setShowNewQuote(false);
    setNewQuoteTitle(''); setNewQuoteItems([{ description: '', qty: 1, rate: 0, amount: 0 }]); setNewQuoteTax('0');
  }

  async function handleCreateSig(e: React.FormEvent) {
    e.preventDefault();
    if (!lead) return;
    await createSig.mutateAsync({ leadId: lead.id, ...sigForm });
    setShowNewSig(false);
    setSigForm({ title: '', signerName: '', signerEmail: '' });
  }

  async function handleSendSig(sigId: string) {
    const result = await sendSig.mutateAsync(sigId);
    if (result.signUrl) setSentSigLink(result.signUrl);
  }

  if (isLoading && !lead) {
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

  const allTasks    = (lead as any).tasks ?? [];
  const openTasks   = allTasks.filter((t: any) => !t.isCompleted);
  const doneTasks   = allTasks.filter((t: any) => t.isCompleted);
  const emailLogs   = (lead as any).emailLogs ?? [];

  return (
    <div className="space-y-5">
      {/* ── Top bar ── */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => router.push('/leads')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to leads
        </Button>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          {(proposalError || callMsg) && (
            <p className="text-xs text-destructive max-w-xs truncate">{proposalError || callMsg}</p>
          )}
          {lead.phone && (
            <Button
              variant="outline" size="sm"
              onClick={() => setShowWhatsApp(true)}
              title="Send WhatsApp message via Twilio"
            >
              <MessageSquare className="h-4 w-4 mr-2" /> WhatsApp
            </Button>
          )}
          {lead.phone && (
            <Button
              variant="outline" size="sm"
              onClick={handleStartCall}
              disabled={calling}
              title="Start an AI outbound call via Vapi"
            >
              {calling ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <PhoneCall className="h-4 w-4 mr-2" />}
              {calling ? 'Calling...' : 'AI Call'}
            </Button>
          )}
          <Button
            variant="outline" size="sm"
            onClick={handleEnrich}
            disabled={enriching || !lead.company}
            title={!lead.company ? 'Add a company name to enable AI enrichment' : 'Enrich with company data using Gemini AI'}
          >
            {enriching ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
            {enriching ? 'Enriching...' : 'Enrich'}
          </Button>
          <Button variant="outline" size="sm" onClick={handleGenerateProposal} disabled={generatingProposal}>
            {generatingProposal ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <FileText className="h-4 w-4 mr-2" />}
            {generatingProposal ? 'Generating...' : 'Proposal'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowEdit(true)}>
            <Pencil className="h-4 w-4 mr-2" /> Edit
          </Button>
        </div>
      </div>

      {/* ── Profile header card ── */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-5">
        <div className="flex items-start gap-4">
          <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center text-xl font-bold text-primary flex-shrink-0">
            {lead.firstName.charAt(0)}{lead.lastName.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-foreground">{lead.firstName} {lead.lastName}</h1>
            {(lead.title || lead.company) && (
              <p className="text-sm text-muted-foreground">
                {lead.title}{lead.title && lead.company ? ' at ' : ''}{lead.company}
              </p>
            )}
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <DropdownMenu>
                <DropdownMenuTrigger className="cursor-pointer">
                  <LeadStatusBadge status={lead.status as any} />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  {Object.values(LeadStatus).map((s) => (
                    <DropdownMenuItem
                      key={s}
                      onClick={() => updateLead.mutateAsync({ status: s as any })}
                      className="capitalize"
                    >
                      {s}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <LeadScore score={lead.score} showLabel size="sm" />
              <span className="text-xs text-muted-foreground capitalize">{lead.source.replace('_', ' ')}</span>
            </div>
          </div>
        </div>

        {/* Contact grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 border-t border-border">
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
              <span className="truncate">{lead.company}</span>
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
              <span className="truncate">{[lead.location, lead.country].filter(Boolean).join(', ')}</span>
            </div>
          )}
          {(lead as any).industry && (
            <div className="flex items-center gap-2 text-sm">
              <TrendingUp className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <span className="truncate">{(lead as any).industry}</span>
            </div>
          )}
          {canAssign ? (
            <div className="flex items-center gap-2 text-sm">
              <Users className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <DropdownMenu>
                <DropdownMenuTrigger className="hover:text-primary transition-colors truncate text-left">
                  {(lead as any).assignedUser ? `Assigned to ${(lead as any).assignedUser.name}` : 'Unassigned'}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  {teamMembers.map((m: any) => (
                    <DropdownMenuItem key={m.id} onClick={() => handleAssign(m.id)}>
                      {m.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (lead as any).assignedUser ? (
            <div className="flex items-center gap-2 text-sm">
              <Users className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <span className="truncate">Assigned to {(lead as any).assignedUser.name}</span>
            </div>
          ) : null}
        </div>

        {lead.notes && (
          <div className="pt-4 border-t border-border">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Notes</p>
            <p className="text-sm text-muted-foreground whitespace-pre-line">{lead.notes}</p>
          </div>
        )}

        <div className="pt-4 border-t border-border space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(lead.tags ?? []).map((t: string) => (
              <span key={t} className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs font-medium text-foreground">
                {t}
                <button
                  onClick={() => handleRemoveTag(t)}
                  className="text-muted-foreground hover:text-destructive transition-colors ml-0.5"
                >×</button>
              </span>
            ))}
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') { e.preventDefault(); handleAddTag(tagInput); setTagInput(''); }
              }}
              placeholder="Add tag…"
              className="text-xs bg-transparent border-none outline-none text-muted-foreground placeholder:text-muted-foreground/50 w-20 min-w-0"
            />
          </div>
          <div className="flex gap-3 text-xs text-muted-foreground">
            <span>Added {formatDate(lead.createdAt)}</span>
            <span>Updated {formatRelativeTime(lead.updatedAt)}</span>
          </div>
        </div>
      </div>

      {/* ── Enrichment result banner ── */}
      {(enrichResult || enrichError) && (
        <div className={cn('rounded-xl border p-4 space-y-2', enrichError ? 'border-destructive/30 bg-destructive/5' : 'border-green-200 bg-green-50')}>
          {enrichError ? (
            <p className="text-sm text-destructive">{enrichError}</p>
          ) : enrichResult && (
            <>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-green-600" />
                <p className="text-sm font-semibold text-green-800">AI Enrichment complete</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {enrichResult.size      && <div><p className="text-xs text-muted-foreground">Company size</p><p className="text-sm font-medium">{enrichResult.size}</p></div>}
                {enrichResult.revenue   && <div><p className="text-xs text-muted-foreground">Est. revenue</p><p className="text-sm font-medium">{enrichResult.revenue}</p></div>}
                {enrichResult.industry  && <div><p className="text-xs text-muted-foreground">Industry</p><p className="text-sm font-medium">{enrichResult.industry}</p></div>}
                {enrichResult.location  && <div><p className="text-xs text-muted-foreground">HQ</p><p className="text-sm font-medium">{enrichResult.location}</p></div>}
              </div>
              {enrichResult.description && <p className="text-xs text-muted-foreground italic">{enrichResult.description}</p>}
              {enrichResult.techStack?.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {enrichResult.techStack.map((t: string) => <Badge key={t} variant="outline" className="text-xs"><Zap className="h-2.5 w-2.5 mr-1" />{t}</Badge>)}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ── Signed link banner ── */}
      {sentSigLink && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 flex items-center gap-4">
          <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
          <p className="flex-1 text-sm text-green-800 truncate">Signature sent: <span className="font-mono text-xs">{sentSigLink}</span></p>
          <Button size="sm" variant="outline" className="border-green-300 flex-shrink-0" onClick={() => navigator.clipboard.writeText(sentSigLink)}>
            <Copy className="h-3.5 w-3.5 mr-1" />Copy
          </Button>
          <button onClick={() => setSentSigLink(null)} className="text-green-400 hover:text-green-600 text-lg">×</button>
        </div>
      )}

      {/* ── Tabs ── */}
      <Tabs defaultValue="activities" onValueChange={(v) => setVisited((p) => new Set([...p, v]))}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="activities">Activities ({(lead as any).activities?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="tasks">Tasks ({openTasks.length}{doneTasks.length > 0 ? `+${doneTasks.length}` : ''})</TabsTrigger>
          <TabsTrigger value="emails"><Mail className="h-3.5 w-3.5 mr-1" />Emails ({emailLogs.length})</TabsTrigger>
          <TabsTrigger value="deals">Deals ({(lead as any).deals?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="contacts">Contacts ({(lead as any).contacts?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="quotes"><Receipt className="h-3.5 w-3.5 mr-1" />Quotes ({(quotes as Quote[]).length})</TabsTrigger>
          <TabsTrigger value="signatures"><PenLine className="h-3.5 w-3.5 mr-1" />Signatures ({(signatures as any[]).length})</TabsTrigger>
          <TabsTrigger value="files">Files</TabsTrigger>
        </TabsList>

        {/* Activities */}
        <TabsContent value="activities" className="mt-4">
          {visited.has('activities') && (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <p className="text-sm font-semibold text-foreground">Activity log</p>
                <Button size="sm" variant="outline" onClick={() => setShowLogActivity(true)}>
                  <Plus className="h-3.5 w-3.5 mr-1" /> Log activity
                </Button>
              </div>
              {(lead as any).activities?.length > 0 ? (
                <div className="divide-y divide-border">
                  {(lead as any).activities.map((a: any) => (
                    <div key={a.id} className="flex gap-3 px-5 py-3.5">
                      <div className={cn('h-7 w-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5', ACTIVITY_COLOR[a.type] ?? 'bg-muted text-muted-foreground')}>
                        {ACTIVITY_ICON[a.type] ?? <StickyNote className="h-3.5 w-3.5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-medium text-foreground">{a.subject}</p>
                          <Badge variant="outline" className="text-xs capitalize">{a.type}</Badge>
                        </div>
                        {a.body && <p className="text-sm text-muted-foreground mt-0.5">{a.body}</p>}
                        <p className="text-xs text-muted-foreground mt-1">{formatRelativeTime(a.createdAt)} · {a.user?.name}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center space-y-3">
                  <p className="text-sm text-muted-foreground">No activities yet</p>
                  <Button size="sm" variant="outline" onClick={() => setShowLogActivity(true)}>
                    <Plus className="h-3.5 w-3.5 mr-1" /> Log first activity
                  </Button>
                </div>
              )}
            </div>
          )}
        </TabsContent>

        {/* Tasks */}
        <TabsContent value="tasks" className="mt-4">
          {visited.has('tasks') && (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <p className="text-sm font-semibold text-foreground">
                  {openTasks.length} open · {doneTasks.length} completed
                </p>
                <div className="flex items-center gap-2">
                  {doneTasks.length > 0 && (
                    <Button size="sm" variant="ghost" className="text-xs" onClick={() => setShowCompleted((p) => !p)}>
                      <ChevronDown className={cn('h-3.5 w-3.5 mr-1 transition-transform', showCompleted && 'rotate-180')} />
                      {showCompleted ? 'Hide' : 'Show'} completed
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => setShowAddTask(true)}>
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add task
                  </Button>
                </div>
              </div>
              {allTasks.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-8">No tasks yet</p>
              ) : (
                <div className="divide-y divide-border">
                  {[...openTasks, ...(showCompleted ? doneTasks : [])].map((t: any) => (
                    <div key={t.id} className={cn('flex items-center gap-3 px-5 py-3', t.isCompleted && 'opacity-50')}>
                      <button
                        onClick={() => !t.isCompleted && completeTask.mutate(t.id)}
                        disabled={t.isCompleted || completeTask.isPending}
                        className="flex-shrink-0 text-muted-foreground hover:text-primary transition-colors disabled:cursor-default"
                      >
                        {t.isCompleted ? <CheckCircle2 className="h-4 w-4 text-green-500" /> : <Circle className="h-4 w-4" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className={cn('text-sm font-medium text-foreground', t.isCompleted && 'line-through text-muted-foreground')}>
                          {t.title}
                        </p>
                        {t.dueDate && <p className="text-xs text-muted-foreground">Due {formatDate(t.dueDate)}</p>}
                      </div>
                      <Badge variant="outline" className={cn('text-xs capitalize flex-shrink-0', PRIORITY_BADGE[t.priority] ?? '')}>
                        {t.priority}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </TabsContent>

        {/* Emails */}
        <TabsContent value="emails" className="mt-4">
          {visited.has('emails') && (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="px-5 py-4 border-b border-border">
                <p className="text-sm font-semibold text-foreground">Emails sent via CRM</p>
              </div>
              {emailLogs.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-8">No emails sent to this lead yet</p>
              ) : (
                <div className="divide-y divide-border">
                  {emailLogs.map((log: any) => (
                    <div key={log.id} className="flex items-center gap-4 px-5 py-3.5">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{log.subject}</p>
                        <p className="text-xs text-muted-foreground">{log.toEmail} · {formatRelativeTime(log.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {log.openedAt  && <span className="flex items-center gap-1 text-xs text-blue-600"  title={`Opened ${formatDate(log.openedAt)}`}><Eye className="h-3 w-3" />Opened</span>}
                        {log.clickedAt && <span className="flex items-center gap-1 text-xs text-purple-600" title={`Clicked ${formatDate(log.clickedAt)}`}><MousePointerClick className="h-3 w-3" />Clicked</span>}
                        <Badge variant="outline" className={cn('text-xs capitalize', EMAIL_STATUS[log.status] ?? '')}>
                          {log.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </TabsContent>

        {/* Deals */}
        <TabsContent value="deals" className="mt-4">
          {visited.has('deals') && (
            <div className="rounded-xl border border-border bg-card p-5">
              {(lead as any).deals?.length > 0 ? (
                <div className="space-y-3">
                  {(lead as any).deals.map((d: any) => (
                    <div key={d.id} className="flex items-center justify-between rounded-lg bg-muted/30 px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-foreground">{d.title}</p>
                        <p className="text-xs text-muted-foreground capitalize">{d.stage.replace('_', ' ')} · {formatDate(d.createdAt)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-foreground">{d.currency} {Number(d.value).toLocaleString()}</p>
                        {d.probability > 0 && <p className="text-xs text-muted-foreground">{d.probability}% probability</p>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-sm text-muted-foreground py-4">No deals yet</p>
              )}
            </div>
          )}
        </TabsContent>

        {/* Contacts */}
        <TabsContent value="contacts" className="mt-4">
          {visited.has('contacts') && (
            <div className="rounded-xl border border-border bg-card p-5">
              {(lead as any).contacts?.length > 0 ? (
                <div className="space-y-3">
                  {(lead as any).contacts.map((c: any) => (
                    <div key={c.id} className="flex items-center gap-3 rounded-lg bg-muted/30 px-4 py-3">
                      <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary">
                        {c.firstName.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{c.firstName} {c.lastName}</p>
                        {c.title && <p className="text-xs text-muted-foreground">{c.title}</p>}
                        {c.email && <p className="text-xs text-muted-foreground">{c.email}</p>}
                      </div>
                      {c.phone && <p className="text-xs text-muted-foreground">{c.phone}</p>}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-sm text-muted-foreground py-4">No contacts yet</p>
              )}
            </div>
          )}
        </TabsContent>

        {/* Quotes */}
        <TabsContent value="quotes" className="mt-4">
          {visited.has('quotes') && (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <p className="text-sm font-semibold text-foreground">Quotes</p>
                <Button size="sm" variant="outline" onClick={() => setShowNewQuote(true)}>
                  <Plus className="h-3.5 w-3.5 mr-1" />New quote
                </Button>
              </div>
              {(quotes as Quote[]).length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-8">No quotes yet</p>
              ) : (
                <div className="divide-y divide-border">
                  {(quotes as Quote[]).map((q) => {
                    const cfg = QUOTE_STATUS[q.status] ?? QUOTE_STATUS['draft']!;
                    return (
                      <div key={q.id} className="flex items-center gap-4 px-5 py-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground">{q.title}</p>
                          <p className="text-xs text-muted-foreground">#{q.id.slice(-6).toUpperCase()} · {formatDate(q.createdAt)}</p>
                        </div>
                        <Badge variant="outline" className={cn('text-xs', cfg.className)}>{cfg.label}</Badge>
                        <span className="text-sm font-semibold">{formatCurrency(Number(q.total), q.currency)}</span>
                        <DropdownMenu>
                          {/* eslint-disable-next-line @typescript-eslint/ban-ts-comment */}
                          {/* @ts-ignore — Radix asChild + React 19 type incompatibility */}
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-4 w-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {q.status === 'draft' && <DropdownMenuItem onClick={() => sendQuote.mutate(q.id)}><Send className="h-3.5 w-3.5 mr-2" />Mark as sent</DropdownMenuItem>}
                            {q.status === 'sent' && <>
                              <DropdownMenuItem onClick={() => updateStatus.mutate({ id: q.id, status: 'accepted' })}><CheckCircle className="h-3.5 w-3.5 mr-2 text-green-500" />Mark accepted</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => updateStatus.mutate({ id: q.id, status: 'declined' })}><XCircle className="h-3.5 w-3.5 mr-2 text-red-500" />Mark declined</DropdownMenuItem>
                            </>}
                            <DropdownMenuItem className="text-destructive" onClick={() => { if (confirm('Delete quote?')) deleteQuote.mutate(q.id); }}>
                              <Trash2 className="h-3.5 w-3.5 mr-2" />Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </TabsContent>

        {/* Signatures */}
        <TabsContent value="signatures" className="mt-4">
          {visited.has('signatures') && (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <p className="text-sm font-semibold text-foreground">Signature requests</p>
                <Button size="sm" variant="outline" onClick={() => setShowNewSig(true)}>
                  <Plus className="h-3.5 w-3.5 mr-1" />New request
                </Button>
              </div>
              {(signatures as any[]).length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-8">No signature requests yet</p>
              ) : (
                <div className="divide-y divide-border">
                  {(signatures as any[]).map((s) => {
                    const cfg = SIG_STATUS[s.status] ?? SIG_STATUS['draft']!;
                    return (
                      <div key={s.id} className="flex items-center gap-4 px-5 py-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground">{s.title}</p>
                          <p className="text-xs text-muted-foreground">{s.signerName} · {formatDate(s.createdAt)}</p>
                        </div>
                        <Badge variant="outline" className={cn('text-xs', cfg.className)}>{cfg.label}</Badge>
                        <DropdownMenu>
                          {/* @ts-ignore — Radix asChild + React 19 type incompatibility */}
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-4 w-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {s.status === 'draft' && <DropdownMenuItem onClick={() => handleSendSig(s.id)}><Send className="h-3.5 w-3.5 mr-2" />Send request</DropdownMenuItem>}
                            {['sent','viewed'].includes(s.status) && (
                              <DropdownMenuItem onClick={() => navigator.clipboard.writeText(`${window.location.origin}/sign/${s.token}`)}>
                                <Copy className="h-3.5 w-3.5 mr-2" />Copy sign link
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem className="text-destructive" onClick={() => { if (confirm('Delete request?')) deleteSig.mutate(s.id); }}>
                              <Trash2 className="h-3.5 w-3.5 mr-2" />Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </TabsContent>

        {/* Files / Attachments */}
        <TabsContent value="files" className="mt-4">
          <AttachmentsTab leadId={id} />
        </TabsContent>
      </Tabs>

      {/* ── WhatsApp dialog ── */}
      <Dialog open={showWhatsApp} onOpenChange={(o) => !o && setShowWhatsApp(false)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-green-600" />
              Send WhatsApp — {lead?.phone}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSendWhatsApp} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label>Message</Label>
              <Textarea
                value={waMessage}
                onChange={(e) => setWaMessage(e.target.value)}
                placeholder="Hi {{name}}, just following up..."
                rows={4}
                required
              />
            </div>
            {waError && <p className="text-xs text-destructive">{waError}</p>}
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setShowWhatsApp(false)}>Cancel</Button>
              <Button type="submit" disabled={waSending || !waMessage.trim()}>
                {waSending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Sending...</> : <><Send className="h-4 w-4 mr-2" />Send</>}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Proposal dialog ── */}
      {proposalData && <ProposalDialog data={proposalData} onClose={() => setProposalData(null)} />}

      {/* ── Log Activity dialog ── */}
      <Dialog open={showLogActivity} onOpenChange={(o) => !o && setShowLogActivity(false)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Log Activity</DialogTitle></DialogHeader>
          <form onSubmit={handleLogActivity} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={activityForm.type} onValueChange={(v) => setActivityForm((p) => ({ ...p, type: v ?? 'call' }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['call','email','meeting','note','sms'].map((t) => (
                    <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="act-subject">Subject *</Label>
              <Input id="act-subject" value={activityForm.subject} onChange={(e) => setActivityForm((p) => ({ ...p, subject: e.target.value }))} placeholder="e.g. Discovery call" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="act-body">Notes</Label>
              <Textarea id="act-body" value={activityForm.body} onChange={(e) => setActivityForm((p) => ({ ...p, body: e.target.value }))} rows={3} placeholder="What was discussed?" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="act-outcome">Outcome</Label>
              <Input id="act-outcome" value={activityForm.outcome} onChange={(e) => setActivityForm((p) => ({ ...p, outcome: e.target.value }))} placeholder="e.g. Interested, needs follow-up" />
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <Button type="button" variant="outline" onClick={() => setShowLogActivity(false)}>Cancel</Button>
              <Button type="submit" disabled={!activityForm.subject}>Log activity</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Add Task dialog ── */}
      <Dialog open={showAddTask} onOpenChange={(o) => !o && setShowAddTask(false)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Add Task</DialogTitle></DialogHeader>
          <form onSubmit={handleCreateTask} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="lt-title">Title *</Label>
              <Input id="lt-title" value={taskForm.title} onChange={(e) => setTaskForm((p) => ({ ...p, title: e.target.value }))} placeholder="Follow up call" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="lt-due">Due date</Label>
                <Input id="lt-due" type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm((p) => ({ ...p, dueDate: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select value={taskForm.priority} onValueChange={(v) => setTaskForm((p) => ({ ...p, priority: v ?? 'medium' }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <Button type="button" variant="outline" onClick={() => setShowAddTask(false)}>Cancel</Button>
              <Button type="submit" disabled={createTask.isPending || !taskForm.title}>
                {createTask.isPending ? 'Creating...' : 'Create task'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Edit lead ── */}
      <LeadForm open={showEdit} lead={lead as any} onClose={() => setShowEdit(false)} />

      {/* ── New Quote dialog ── */}
      <Dialog open={showNewQuote} onOpenChange={o => !o && setShowNewQuote(false)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>New quote for {lead.firstName} {lead.lastName}</DialogTitle></DialogHeader>
          <form onSubmit={handleCreateQuote} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="nq-title">Quote title *</Label>
              <Input id="nq-title" value={newQuoteTitle} onChange={e => setNewQuoteTitle(e.target.value)} placeholder="Web Design Proposal" required />
            </div>
            <div className="space-y-1.5">
              <Label>Line items</Label>
              {newQuoteItems.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-1 items-center">
                  <Input className="col-span-6 h-8 text-sm" value={item.description} onChange={e => { const n=[...newQuoteItems]; n[idx]={...n[idx]!,description:e.target.value}; setNewQuoteItems(n); }} placeholder="Description" />
                  <Input className="col-span-2 h-8 text-sm" type="number" min="1" value={item.qty} onChange={e => { const n=[...newQuoteItems]; n[idx]={...n[idx]!,qty:Number(e.target.value),amount:Number(e.target.value)*(n[idx]!.rate)}; setNewQuoteItems(n); }} />
                  <Input className="col-span-3 h-8 text-sm" type="number" min="0" value={item.rate} onChange={e => { const n=[...newQuoteItems]; n[idx]={...n[idx]!,rate:Number(e.target.value),amount:(n[idx]!.qty)*Number(e.target.value)}; setNewQuoteItems(n); }} placeholder="Rate" />
                  <button type="button" onClick={() => setNewQuoteItems(newQuoteItems.filter((_,i)=>i!==idx))} className="col-span-1 text-muted-foreground hover:text-destructive text-xs">✕</button>
                </div>
              ))}
              <Button type="button" variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setNewQuoteItems([...newQuoteItems,{description:'',qty:1,rate:0,amount:0}])}>
                <Plus className="h-3 w-3 mr-1" />Add item
              </Button>
            </div>
            <div className="flex items-center gap-4">
              <div className="space-y-1.5 flex-1">
                <Label htmlFor="nq-tax">Tax (%)</Label>
                <Input id="nq-tax" type="number" min="0" max="100" value={newQuoteTax} onChange={e => setNewQuoteTax(e.target.value)} />
              </div>
              <div className="pt-6 text-right text-sm font-semibold">
                Total: {formatCurrency(newQuoteItems.reduce((s,i)=>s+i.qty*i.rate,0)*(1+Number(newQuoteTax)/100))}
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <Button type="button" variant="outline" onClick={() => setShowNewQuote(false)}>Cancel</Button>
              <Button type="submit" disabled={createQuote.isPending || !newQuoteTitle}>{createQuote.isPending ? 'Creating...' : 'Create quote'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── New Signature dialog ── */}
      <Dialog open={showNewSig} onOpenChange={o => !o && setShowNewSig(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>New signature request</DialogTitle></DialogHeader>
          <form onSubmit={handleCreateSig} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="ns-title">Document title *</Label>
              <Input id="ns-title" value={sigForm.title} onChange={e => setSigForm(p=>({...p,title:e.target.value}))} placeholder="Service Agreement" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ns-name">Signer name *</Label>
                <Input id="ns-name" value={sigForm.signerName} onChange={e => setSigForm(p=>({...p,signerName:e.target.value}))} placeholder={`${lead.firstName} ${lead.lastName}`} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ns-email">Signer email *</Label>
                <Input id="ns-email" type="email" value={sigForm.signerEmail} onChange={e => setSigForm(p=>({...p,signerEmail:e.target.value}))} placeholder={lead.email ?? 'email@company.com'} required />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <Button type="button" variant="outline" onClick={() => setShowNewSig(false)}>Cancel</Button>
              <Button type="submit" disabled={createSig.isPending || !sigForm.title || !sigForm.signerName || !sigForm.signerEmail}>
                {createSig.isPending ? 'Creating...' : 'Create request'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
