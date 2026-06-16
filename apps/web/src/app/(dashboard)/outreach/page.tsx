'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useTemplates, useCreateTemplate, useUpdateTemplate, useDeleteTemplate, useWriteEmail, useEmailStats, useSendBulk, useEmailHistory, useBestSendTime, type EmailTemplate } from '@/hooks/useTemplates';
import { useSequences, useCreateSequence, useUpdateSequence, useDeleteSequence, useEnrollLeads, useSequenceEnrollments, useUnenrollLead, type Sequence, type SequenceStep } from '@/hooks/useSequences';
import { useLeads } from '@/hooks/useLeads';
import { cn, formatDate, formatRelativeTime } from '@/lib/utils';
import { Plus, Pencil, Trash2, Copy, Sparkles, Mail, FileText, Eye, EyeOff, Check, Loader2, Send, Clock, GitBranch, Users, X, GripVertical, ChevronDown, ChevronUp } from 'lucide-react';

// ─── Variables hint ───────────────────────────────────────────────────────────

const VARIABLES = ['{{firstName}}', '{{lastName}}', '{{company}}', '{{title}}', '{{industry}}'];

// ─── Template form dialog ─────────────────────────────────────────────────────

function TemplateDialog({
  open, onClose, template,
}: { open: boolean; onClose: () => void; template?: EmailTemplate | null }) {
  const createTemplate = useCreateTemplate();
  const updateTemplate = useUpdateTemplate();

  const [name,    setName]    = useState(template?.name    ?? '');
  const [subject, setSubject] = useState(template?.subject ?? '');
  const [body,    setBody]    = useState(template?.body    ?? '');
  const [tagInput, setTagInput] = useState('');
  const [tags,    setTags]    = useState<string[]>(template?.tags ?? []);
  const [preview, setPreview] = useState(false);
  const [error,   setError]   = useState('');

  useEffect(() => {
    setName(template?.name ?? '');
    setSubject(template?.subject ?? '');
    setBody(template?.body ?? '');
    setTags(template?.tags ?? []);
    setPreview(false);
    setError('');
  }, [template?.id]);

  function addTag(v: string) {
    const t = v.trim().toLowerCase();
    if (t && !tags.includes(t)) setTags((p) => [...p, t]);
    setTagInput('');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      if (template) {
        await updateTemplate.mutateAsync({ id: template.id, name, subject, body, tags });
      } else {
        await createTemplate.mutateAsync({ name, subject, body, tags });
      }
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Failed to save template');
    }
  }

  const isPending = createTemplate.isPending || updateTemplate.isPending;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between pr-8">
            <span>{template ? 'Edit template' : 'New template'}</span>
            <Button type="button" variant="ghost" size="sm" onClick={() => setPreview((p) => !p)}>
              {preview ? <EyeOff className="h-4 w-4 mr-1" /> : <Eye className="h-4 w-4 mr-1" />}
              {preview ? 'Edit' : 'Preview'}
            </Button>
          </DialogTitle>
        </DialogHeader>

        {preview ? (
          <div className="space-y-3 pt-2">
            <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Subject</p>
              <p className="text-sm font-medium text-foreground">{subject || '(no subject)'}</p>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Body</p>
              <pre className="text-sm text-foreground whitespace-pre-wrap font-sans">{body || '(empty body)'}</pre>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="tpl-name">Template name *</Label>
              <Input id="tpl-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Cold Intro — SaaS" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tpl-subject">Subject line *</Label>
              <Input id="tpl-subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Quick question about {{company}}" required />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="tpl-body">Body *</Label>
                <div className="flex gap-1 flex-wrap justify-end">
                  {VARIABLES.map((v) => (
                    <button
                      key={v}
                      type="button"
                      className="text-xs bg-primary/10 text-primary rounded px-1.5 py-0.5 hover:bg-primary/20 transition-colors"
                      onClick={() => setBody((b) => b + v)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
              <Textarea
                id="tpl-body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Hi {{firstName}}, I noticed {{company}} is..."
                rows={8}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Tags</Label>
              <div className="flex gap-2">
                <Input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(tagInput); } }}
                  placeholder="Type and press Enter"
                  className="flex-1"
                />
                <Button type="button" variant="outline" size="sm" onClick={() => addTag(tagInput)}>Add</Button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {tags.map((t) => (
                    <Badge key={t} variant="outline" className="text-xs gap-1">
                      {t}
                      <button type="button" onClick={() => setTags((p) => p.filter((x) => x !== t))} className="hover:text-destructive">×</button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex justify-end gap-3 pt-1">
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={isPending || !name || !subject || !body}>
                {isPending ? 'Saving...' : template ? 'Save changes' : 'Create template'}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Templates tab ────────────────────────────────────────────────────────────

function TemplatesTab() {
  const router = useRouter();
  const { data: templates = [], isLoading } = useTemplates();
  const deleteTemplate = useDeleteTemplate();
  const [showCreate, setShowCreate] = useState(false);
  const [editTemplate, setEditTemplate] = useState<EmailTemplate | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  function copyBody(t: EmailTemplate) {
    navigator.clipboard.writeText(`Subject: ${t.subject}\n\n${t.body}`);
    setCopied(t.id);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{templates.length} template{templates.length !== 1 ? 's' : ''}</p>
        <Button size="sm" onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4 mr-1" /> New template
        </Button>
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">Loading...</div>
      ) : templates.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center space-y-3">
          <FileText className="h-8 w-8 text-muted-foreground mx-auto" />
          <p className="text-sm text-muted-foreground">No templates yet — create your first email template</p>
          <Button variant="outline" size="sm" onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4 mr-1" /> Create template
          </Button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {templates.map((t) => (
            <div key={t.id} className="rounded-xl border border-border bg-card p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{t.name}</p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{t.subject}</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground line-clamp-2">{t.body}</p>
              {t.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {t.tags.map((tag) => (
                    <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-2 pt-1 border-t border-border">
                <p className="text-xs text-muted-foreground flex-1">Updated {formatDate(t.updatedAt)}</p>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => router.push(`/outreach/templates/${t.id}`)} title="View detail">
                  <Eye className="h-3.5 w-3.5" />
                </Button>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => copyBody(t)} title="Copy">
                  {copied === t.id ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditTemplate(t)} title="Edit">
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => deleteTemplate.mutate(t.id)} title="Delete">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <TemplateDialog open={showCreate} onClose={() => setShowCreate(false)} />
      <TemplateDialog open={!!editTemplate} onClose={() => setEditTemplate(null)} template={editTemplate} />
    </div>
  );
}

// ─── AI Writer tab ────────────────────────────────────────────────────────────

const TONES = [
  { value: 'formal',  label: 'Formal',  desc: 'Professional and polished' },
  { value: 'casual',  label: 'Casual',  desc: 'Friendly and conversational' },
  { value: 'direct',  label: 'Direct',  desc: 'Concise, no fluff' },
];

const GOALS = [
  { value: 'book_demo',      label: 'Book a demo' },
  { value: 'schedule_call',  label: 'Schedule a call' },
  { value: 'get_reply',      label: 'Start a conversation' },
  { value: 'send_quote',     label: 'Send a quote' },
];

function AiWriterTab() {
  const { data: leadsData } = useLeads({ limit: 200 });
  const { data: templates = [] } = useTemplates();
  const writeEmail     = useWriteEmail();
  const createTemplate = useCreateTemplate();

  const [leadId,  setLeadId]  = useState('');
  const [tone,    setTone]    = useState('direct');
  const [goal,    setGoal]    = useState('book_demo');
  const [result,  setResult]  = useState<{ subject: string; body: string } | null>(null);
  const [error,   setError]   = useState('');
  const [copied,  setCopied]  = useState(false);
  const [saved,   setSaved]   = useState(false);

  const { data: bestTime } = useBestSendTime(leadId || undefined);

  async function handleGenerate() {
    if (!leadId) return;
    setError('');
    setResult(null);
    try {
      const out = await writeEmail.mutateAsync({ leadId, tone, goal });
      setResult(out);
    } catch (err: any) {
      const raw = err.response?.data?.error ?? '';
      setError(raw.includes('GEMINI_API_KEY')
        ? 'AI writing requires a GEMINI_API_KEY on the server.'
        : (raw || 'Generation failed'));
    }
  }

  function handleCopy() {
    if (!result) return;
    navigator.clipboard.writeText(`Subject: ${result.subject}\n\n${result.body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleSaveTemplate() {
    if (!result) return;
    const lead = (leadsData?.data ?? []).find((l: any) => l.id === leadId);
    await createTemplate.mutateAsync({
      name: `AI — ${result.subject.slice(0, 40)}`,
      subject: result.subject,
      body: result.body,
      tags: ['ai-generated', goal.replace('_', '-')],
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <p className="text-sm font-semibold text-foreground">AI Cold Email Writer</p>
        </div>
        <p className="text-xs text-muted-foreground">
          Generates a personalised email using the lead's data. Requires <code className="bg-muted px-1 rounded text-xs">GEMINI_API_KEY</code>.
        </p>

        <div className="space-y-1.5">
          <Label>Lead *</Label>
          <Select value={leadId} onValueChange={setLeadId}>
            <SelectTrigger>
              <SelectValue placeholder="Select a lead to write to" />
            </SelectTrigger>
            <SelectContent>
              {(leadsData?.data ?? []).map((lead: any) => (
                <SelectItem key={lead.id} value={lead.id}>
                  {lead.firstName} {lead.lastName}{lead.company ? ` · ${lead.company}` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {leadId && bestTime && bestTime.sampleSize >= 3 && (
          <div className="flex items-center gap-2 rounded-lg bg-blue-50 border border-blue-200 px-3 py-2">
            <Clock className="h-4 w-4 text-blue-600 flex-shrink-0" />
            <p className="text-xs text-blue-700">{bestTime.message}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Tone</Label>
            <div className="flex flex-col gap-2">
              {TONES.map((t) => (
                <label key={t.value} className={cn('flex items-start gap-2.5 rounded-lg border p-3 cursor-pointer transition-colors', tone === t.value ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/30')}>
                  <input type="radio" name="tone" value={t.value} checked={tone === t.value} onChange={() => setTone(t.value)} className="mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-foreground">{t.label}</p>
                    <p className="text-xs text-muted-foreground">{t.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Goal</Label>
            <div className="flex flex-col gap-2">
              {GOALS.map((g) => (
                <label key={g.value} className={cn('flex items-center gap-2.5 rounded-lg border p-3 cursor-pointer transition-colors', goal === g.value ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/30')}>
                  <input type="radio" name="goal" value={g.value} checked={goal === g.value} onChange={() => setGoal(g.value)} className="mt-0.5" />
                  <p className="text-sm text-foreground">{g.label}</p>
                </label>
              ))}
            </div>
          </div>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button onClick={handleGenerate} disabled={!leadId || writeEmail.isPending} className="w-full">
          {writeEmail.isPending
            ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Generating...</>
            : <><Sparkles className="h-4 w-4 mr-2" />Generate email</>}
        </Button>
      </div>

      {result && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-foreground">Generated email</p>
            <div className="flex items-center gap-2">
              {saved && <span className="text-xs text-green-600 flex items-center gap-1"><Check className="h-3.5 w-3.5" />Saved</span>}
              <Button size="sm" variant="outline" onClick={handleSaveTemplate} disabled={createTemplate.isPending || saved}>
                <FileText className="h-3.5 w-3.5 mr-1" />Save as template
              </Button>
              <Button size="sm" variant="outline" onClick={handleCopy}>
                {copied ? <Check className="h-3.5 w-3.5 mr-1 text-green-600" /> : <Copy className="h-3.5 w-3.5 mr-1" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Subject</p>
              <p className="text-sm font-medium text-foreground bg-muted/30 rounded-lg px-3 py-2">{result.subject}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Body</p>
              <pre className="text-sm text-foreground whitespace-pre-wrap font-sans bg-muted/30 rounded-lg px-3 py-3">{result.body}</pre>
            </div>
          </div>

          <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => handleGenerate()}>
            <Sparkles className="h-3.5 w-3.5 mr-1" /> Regenerate
          </Button>
        </div>
      )}
    </div>
  );
}

// ─── Bulk send tab ────────────────────────────────────────────────────────────

const STATUS_BADGE: Record<string, string> = {
  queued:  'bg-gray-50 text-gray-600 border-gray-200',
  sent:    'bg-green-50 text-green-700 border-green-200',
  failed:  'bg-red-50 text-red-700 border-red-200',
};

function BulkSendTab() {
  const { data: leadsData } = useLeads({ limit: 200 });
  const { data: templates = [] } = useTemplates();
  const { data: stats } = useEmailStats();
  const { data: bestTime } = useBestSendTime();
  const sendBulk = useSendBulk();

  const [selectedLeads, setSelectedLeads] = useState<string[]>([]);
  const [templateId, setTemplateId] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [result, setResult] = useState<{ queued: number; skipped: number; dailyRemaining: number } | null>(null);
  const [error, setError] = useState('');

  const leads = leadsData?.data ?? [];
  const leadsWithEmail = leads.filter((l: any) => l.email);

  function toggleLead(id: string) {
    setSelectedLeads((p) => p.includes(id) ? p.filter((x) => x !== id) : [...p, id]);
  }

  function toggleAll() {
    const allIds = leadsWithEmail.map((l: any) => l.id);
    setSelectedLeads((p) => p.length === allIds.length ? [] : allIds);
  }

  function handleTemplateSelect(id: string) {
    setTemplateId(id);
    if (id) {
      const tpl = templates.find((t) => t.id === id);
      if (tpl) { setSubject(tpl.subject); setBody(tpl.body); }
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setResult(null);
    try {
      const res = await sendBulk.mutateAsync({ leadIds: selectedLeads, templateId: templateId || undefined, subject, body });
      setResult(res);
      setSelectedLeads([]);
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Send failed');
    }
  }

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Best send time */}
      {bestTime && bestTime.sampleSize >= 3 && (
        <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
          <Clock className="h-4 w-4 text-blue-600 flex-shrink-0" />
          <p className="text-sm text-blue-700">{bestTime.message}</p>
        </div>
      )}

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Sent today', value: stats.sentToday, sub: `${stats.remaining} remaining` },
            { label: 'Total sent',  value: stats.sent,     sub: 'all time' },
            { label: 'Opened',      value: stats.opened,   sub: stats.sent > 0 ? `${Math.round(stats.opened / stats.sent * 100)}% rate` : '—' },
            { label: 'Clicked',     value: stats.clicked,  sub: stats.sent > 0 ? `${Math.round(stats.clicked / stats.sent * 100)}% rate` : '—' },
          ].map(({ label, value, sub }) => (
            <div key={label} className="rounded-xl border border-border bg-card p-4 space-y-1">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="text-2xl font-bold text-foreground">{value}</p>
              <p className="text-xs text-muted-foreground">{sub}</p>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSend} className="space-y-4">
        {/* Lead selection */}
        <div className="rounded-xl border border-border bg-card">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <p className="text-sm font-semibold text-foreground">
              Select recipients — {selectedLeads.length} selected
            </p>
            <Button type="button" variant="ghost" size="sm" onClick={toggleAll}>
              {selectedLeads.length === leadsWithEmail.length ? 'Deselect all' : `Select all (${leadsWithEmail.length})`}
            </Button>
          </div>
          <div className="max-h-56 overflow-y-auto divide-y divide-border">
            {leadsWithEmail.length === 0 ? (
              <p className="px-4 py-6 text-sm text-muted-foreground text-center">No leads with email addresses</p>
            ) : (
              leadsWithEmail.map((lead: any) => (
                <label key={lead.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/30 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedLeads.includes(lead.id)}
                    onChange={() => toggleLead(lead.id)}
                    className="rounded"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground">{lead.firstName} {lead.lastName}{lead.company ? ` · ${lead.company}` : ''}</p>
                    <p className="text-xs text-muted-foreground">{lead.email}</p>
                  </div>
                </label>
              ))
            )}
          </div>
        </div>

        {/* Template picker */}
        <div className="space-y-1.5">
          <Label>Use template (optional)</Label>
          <Select value={templateId} onValueChange={handleTemplateSelect}>
            <SelectTrigger><SelectValue placeholder="Select a template or write custom" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="">Custom email</SelectItem>
              {templates.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Subject + body */}
        <div className="space-y-1.5">
          <Label htmlFor="bulk-subject">Subject *</Label>
          <Input id="bulk-subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Quick question about {{company}}" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bulk-body">Body *</Label>
          <Textarea id="bulk-body" value={body} onChange={(e) => setBody(e.target.value)} rows={6} placeholder="Hi {{firstName}}, ..." required />
          <p className="text-xs text-muted-foreground">{'Variables: {{firstName}} {{lastName}} {{company}} {{title}} — personalised per recipient'}</p>
        </div>

        {error  && <p className="text-sm text-destructive">{error}</p>}
        {result && (
          <div className="rounded-lg bg-green-50 border border-green-200 p-4 space-y-1">
            <p className="text-sm font-medium text-green-700 flex items-center gap-2"><Check className="h-4 w-4" />{result.queued} email{result.queued !== 1 ? 's' : ''} queued</p>
            {result.skipped > 0 && <p className="text-xs text-green-600">{result.skipped} skipped (no email or daily limit)</p>}
            <p className="text-xs text-green-600">{result.dailyRemaining} sends remaining today</p>
          </div>
        )}

        <Button type="submit" disabled={sendBulk.isPending || selectedLeads.length === 0 || !subject || !body}>
          {sendBulk.isPending
            ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Queueing...</>
            : <><Send className="h-4 w-4 mr-2" />Send to {selectedLeads.length} lead{selectedLeads.length !== 1 ? 's' : ''}</>}
        </Button>
      </form>
    </div>
  );
}

// ─── History tab ──────────────────────────────────────────────────────────────

function HistoryTab() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useEmailHistory(page);
  const logs = data?.data ?? [];
  const totalPages = data?.totalPages ?? 1;

  return (
    <div className="space-y-4">
      {isLoading ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">Loading...</div>
      ) : logs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center space-y-2">
          <Clock className="h-8 w-8 text-muted-foreground mx-auto" />
          <p className="text-sm text-muted-foreground">No emails sent yet</p>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card divide-y divide-border">
          {logs.map((log: any) => (
            <div key={log.id} className="flex items-center gap-4 px-4 py-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{log.subject}</p>
                <p className="text-xs text-muted-foreground">
                  {log.lead?.firstName} {log.lead?.lastName}{log.lead?.company ? ` · ${log.lead.company}` : ''} · {log.toEmail}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {log.openedAt  && <span className="text-xs text-blue-600"  title={`Opened ${formatDate(log.openedAt)}`}>Opened</span>}
                {log.clickedAt && <span className="text-xs text-purple-600" title={`Clicked ${formatDate(log.clickedAt)}`}>Clicked</span>}
                <Badge variant="outline" className={cn('text-xs capitalize', STATUS_BADGE[log.status] ?? '')}>
                  {log.status}
                </Badge>
                <span className="text-xs text-muted-foreground">{formatRelativeTime(log.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
      {totalPages > 1 && (
        <div className="flex justify-between items-center text-sm text-muted-foreground">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Sequence builder ─────────────────────────────────────────────────────────

function stepId() { return Math.random().toString(36).slice(2, 9); }

const STEP_STATUS: Record<string, string> = {
  active:    'text-blue-700 border-blue-200 bg-blue-50',
  completed: 'text-green-700 border-green-200 bg-green-50',
  stopped:   'text-gray-600 border-gray-200 bg-gray-50',
  paused:    'text-yellow-700 border-yellow-200 bg-yellow-50',
};

function SequenceBuilderDialog({ open, onClose, sequence }: { open: boolean; onClose: () => void; sequence?: Sequence | null }) {
  const { data: templates = [] } = useTemplates();
  const createSeq = useCreateSequence();
  const updateSeq = useUpdateSequence();

  const [name,  setName]  = useState(sequence?.name ?? '');
  const [steps, setSteps] = useState<SequenceStep[]>(sequence?.steps ?? []);
  const [error, setError] = useState('');
  const [init,  setInit]  = useState(false);

  if (!init && sequence) { setName(sequence.name); setSteps(sequence.steps); setInit(true); }
  if (!init && !sequence) { setInit(true); }

  function addEmail() {
    setSteps((p) => [...p, { id: stepId(), type: 'email', subject: '', body: '' }]);
  }
  function addWait() {
    setSteps((p) => [...p, { id: stepId(), type: 'wait', days: 1 }]);
  }
  function removeStep(id: string) {
    setSteps((p) => p.filter((s) => s.id !== id));
  }
  function updateStep(id: string, patch: Partial<SequenceStep>) {
    setSteps((p) => p.map((s) => s.id === id ? { ...s, ...patch } : s));
  }
  function moveStep(index: number, dir: -1 | 1) {
    setSteps((p) => {
      const next = [...p];
      const target = index + dir;
      if (target < 0 || target >= next.length) return p;
      [next[index], next[target]] = [next[target]!, next[index]!];
      return next;
    });
  }

  function handleTemplateSelect(stepId: string, templateId: string) {
    const tpl = templates.find((t) => t.id === templateId);
    updateStep(stepId, { templateId, subject: tpl?.subject ?? '', body: tpl?.body ?? '' });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!steps.length) { setError('Add at least one step'); return; }
    try {
      if (sequence) {
        await updateSeq.mutateAsync({ id: sequence.id, name, steps });
      } else {
        await createSeq.mutateAsync({ name, steps });
      }
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Save failed');
    }
  }

  const isPending = createSeq.isPending || updateSeq.isPending;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{sequence ? 'Edit sequence' : 'New sequence'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSave} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label>Sequence name *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. SaaS Cold Outreach — 5 day" required />
          </div>

          {/* Steps */}
          <div className="space-y-2">
            <Label>Steps ({steps.length})</Label>
            {steps.length === 0 && (
              <p className="text-sm text-muted-foreground py-2">No steps yet — add an email or a wait below.</p>
            )}
            {steps.map((step, i) => (
              <div key={step.id} className="rounded-lg border border-border bg-muted/20 p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-muted-foreground w-6">#{i + 1}</span>
                  <Badge variant="outline" className={cn('text-xs capitalize', step.type === 'email' ? 'text-blue-700 border-blue-200' : 'text-orange-700 border-orange-200')}>
                    {step.type === 'email' ? '✉ Email' : '⏱ Wait'}
                  </Badge>
                  <div className="flex-1" />
                  <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => moveStep(i, -1)} disabled={i === 0}><ChevronUp className="h-3.5 w-3.5" /></Button>
                  <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => moveStep(i, 1)} disabled={i === steps.length - 1}><ChevronDown className="h-3.5 w-3.5" /></Button>
                  <Button type="button" variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:text-destructive" onClick={() => removeStep(step.id)}><X className="h-3.5 w-3.5" /></Button>
                </div>

                {step.type === 'wait' && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Wait</span>
                    <Input
                      type="number" min="1" max="365"
                      value={step.days ?? 1}
                      onChange={(e) => updateStep(step.id, { days: parseInt(e.target.value) || 1 })}
                      className="w-20 h-8 text-sm"
                    />
                    <span className="text-sm text-muted-foreground">day{(step.days ?? 1) !== 1 ? 's' : ''} before next step</span>
                  </div>
                )}

                {step.type === 'email' && (
                  <div className="space-y-2">
                    <Select value={step.templateId ?? ''} onValueChange={(v) => v ? handleTemplateSelect(step.id, v) : updateStep(step.id, { templateId: undefined })}>
                      <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Use template (optional)" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">Custom email</SelectItem>
                        {templates.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Input
                      value={step.subject ?? ''}
                      onChange={(e) => updateStep(step.id, { subject: e.target.value })}
                      placeholder="Subject line"
                      className="h-8 text-sm"
                    />
                    <Textarea
                      value={step.body ?? ''}
                      onChange={(e) => updateStep(step.id, { body: e.target.value })}
                      placeholder="Email body... use {{firstName}}, {{company}}"
                      rows={3}
                      className="text-sm"
                    />
                  </div>
                )}
              </div>
            ))}

            <div className="flex gap-2 pt-1">
              <Button type="button" variant="outline" size="sm" onClick={addEmail}>
                <Mail className="h-3.5 w-3.5 mr-1" /> Add email step
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={addWait}>
                <Clock className="h-3.5 w-3.5 mr-1" /> Add wait step
              </Button>
            </div>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-3 pt-1">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={isPending || !name || !steps.length}>
              {isPending ? 'Saving...' : sequence ? 'Save changes' : 'Create sequence'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EnrollDialog({ open, onClose, sequence }: { open: boolean; onClose: () => void; sequence: Sequence }) {
  const { data: leadsData } = useLeads({ limit: 200 });
  const { data: enrollments = [] } = useSequenceEnrollments(sequence.id);
  const enrollLeads = useEnrollLeads();
  const unenroll    = useUnenrollLead();

  const [selected, setSelected] = useState<string[]>([]);
  const [result,   setResult]   = useState<{ enrolled: number; skipped: number } | null>(null);

  const enrolledIds = new Set(enrollments.map((e: any) => e.leadId));
  const leads = (leadsData?.data ?? []).filter((l: any) => l.email);

  async function handleEnroll(e: React.FormEvent) {
    e.preventDefault();
    const res = await enrollLeads.mutateAsync({ sequenceId: sequence.id, leadIds: selected });
    setResult(res);
    setSelected([]);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] flex flex-col">
        <DialogHeader><DialogTitle>Enroll leads — {sequence.name}</DialogTitle></DialogHeader>
        <div className="flex-1 overflow-y-auto space-y-4 pt-2">
          {/* Current enrollments */}
          {enrollments.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Currently enrolled ({enrollments.length})</p>
              <div className="rounded-lg border border-border divide-y divide-border max-h-40 overflow-y-auto">
                {enrollments.map((e: any) => (
                  <div key={e.id} className="flex items-center gap-3 px-3 py-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground">{e.lead.firstName} {e.lead.lastName}</p>
                      <p className="text-xs text-muted-foreground">{e.lead.email}</p>
                    </div>
                    <Badge variant="outline" className={cn('text-xs capitalize', STEP_STATUS[e.status] ?? '')}>{e.status}</Badge>
                    {e.status === 'active' && (
                      <Button variant="ghost" size="sm" className="text-xs h-7 text-muted-foreground hover:text-destructive" onClick={() => unenroll.mutate({ sequenceId: sequence.id, leadId: e.leadId })}>
                        Stop
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Enroll new */}
          <form onSubmit={handleEnroll} className="space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Add to sequence</p>
            <div className="rounded-lg border border-border divide-y divide-border max-h-52 overflow-y-auto">
              {leads.filter((l: any) => !enrolledIds.has(l.id)).map((lead: any) => (
                <label key={lead.id} className="flex items-center gap-3 px-3 py-2 hover:bg-muted/30 cursor-pointer">
                  <input type="checkbox" checked={selected.includes(lead.id)} onChange={() => setSelected((p) => p.includes(lead.id) ? p.filter((x) => x !== lead.id) : [...p, lead.id])} className="rounded" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground">{lead.firstName} {lead.lastName}{lead.company ? ` · ${lead.company}` : ''}</p>
                    <p className="text-xs text-muted-foreground">{lead.email}</p>
                  </div>
                </label>
              ))}
              {leads.filter((l: any) => !enrolledIds.has(l.id)).length === 0 && (
                <p className="px-3 py-4 text-sm text-muted-foreground text-center">All leads with emails are enrolled</p>
              )}
            </div>
            {result && <p className="text-sm text-green-600 flex items-center gap-1"><Check className="h-4 w-4" />{result.enrolled} enrolled{result.skipped > 0 ? `, ${result.skipped} skipped` : ''}</p>}
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={onClose}>Close</Button>
              <Button type="submit" disabled={!selected.length || enrollLeads.isPending}>
                {enrollLeads.isPending ? 'Enrolling...' : `Enroll ${selected.length} lead${selected.length !== 1 ? 's' : ''}`}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SequencesTab() {
  const router = useRouter();
  const { data: sequences = [], isLoading } = useSequences();
  const deleteSeq   = useDeleteSequence();
  const updateSeq   = useUpdateSequence();
  const [showCreate, setShowCreate] = useState(false);
  const [editSeq,    setEditSeq]    = useState<Sequence | null>(null);
  const [enrollSeq,  setEnrollSeq]  = useState<Sequence | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{sequences.length} sequence{sequences.length !== 1 ? 's' : ''}</p>
        <Button size="sm" onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4 mr-1" /> New sequence
        </Button>
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">Loading...</div>
      ) : sequences.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center space-y-3">
          <GitBranch className="h-8 w-8 text-muted-foreground mx-auto" />
          <p className="text-sm text-muted-foreground">No sequences yet — create a multi-step email drip</p>
          <Button variant="outline" size="sm" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4 mr-1" />Create sequence</Button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {sequences.map((seq) => {
            const emailSteps = seq.steps.filter((s) => s.type === 'email').length;
            const waitSteps  = seq.steps.filter((s) => s.type === 'wait').length;
            const totalDays  = seq.steps.filter((s) => s.type === 'wait').reduce((n, s) => n + (s.days ?? 0), 0);
            return (
              <div key={seq.id} className="rounded-xl border border-border bg-card p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{seq.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {emailSteps} email{emailSteps !== 1 ? 's' : ''} · {totalDays} day{totalDays !== 1 ? 's' : ''} · {seq.enrollmentCount ?? 0} enrolled
                    </p>
                  </div>
                  <Badge variant="outline" className={cn('text-xs flex-shrink-0', seq.isActive ? 'text-green-700 border-green-200 bg-green-50' : 'text-gray-600 border-gray-200')}>
                    {seq.isActive ? 'Active' : 'Paused'}
                  </Badge>
                </div>

                {/* Step preview */}
                <div className="flex items-center gap-1 flex-wrap">
                  {seq.steps.map((s, i) => (
                    <span key={s.id} className={cn('text-xs px-2 py-0.5 rounded-full border', s.type === 'email' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-orange-50 text-orange-700 border-orange-200')}>
                      {s.type === 'email' ? `✉ Step ${i + 1}` : `⏱ ${s.days}d`}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-1 border-t border-border">
                  <Button size="sm" variant="outline" onClick={() => router.push(`/outreach/sequences/${seq.id}`)}>
                    <Eye className="h-3.5 w-3.5 mr-1" />View
                  </Button>
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => setEnrollSeq(seq)}>
                    <Users className="h-3.5 w-3.5 mr-1" />Enroll
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setEditSeq(seq)}><Pencil className="h-3.5 w-3.5" /></Button>
                  <Button size="sm" variant="outline" onClick={() => updateSeq.mutate({ id: seq.id, isActive: !seq.isActive })}>
                    {seq.isActive ? 'Pause' : 'Resume'}
                  </Button>
                  <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => deleteSeq.mutate(seq.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <SequenceBuilderDialog open={showCreate} onClose={() => setShowCreate(false)} />
      <SequenceBuilderDialog open={!!editSeq} onClose={() => setEditSeq(null)} sequence={editSeq} />
      {enrollSeq && <EnrollDialog open={!!enrollSeq} onClose={() => setEnrollSeq(null)} sequence={enrollSeq} />}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function OutreachPage() {
  const [visited, setVisited] = useState(() => new Set(['templates']));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Outreach</h1>
        <p className="text-sm text-muted-foreground">Templates, AI writer, sequences, and bulk email sending.</p>
      </div>

      <Tabs defaultValue="templates" onValueChange={(v) => setVisited((p) => new Set([...p, v]))}>
        <TabsList className="flex-wrap">
          <TabsTrigger id="tour-templates-tab" value="templates"><FileText className="h-4 w-4 mr-1.5" />Templates</TabsTrigger>
          <TabsTrigger id="tour-sequences-tab" value="sequences"><GitBranch className="h-4 w-4 mr-1.5" />Sequences</TabsTrigger>
          <TabsTrigger id="tour-ai-writer-tab" value="ai-writer"><Sparkles className="h-4 w-4 mr-1.5" />AI Writer</TabsTrigger>
          <TabsTrigger id="tour-bulk-send-tab" value="bulk-send"><Send className="h-4 w-4 mr-1.5" />Bulk Send</TabsTrigger>
          <TabsTrigger id="tour-history-tab" value="history"><Clock className="h-4 w-4 mr-1.5" />History</TabsTrigger>
        </TabsList>
        <TabsContent value="templates"  className="mt-5">{visited.has('templates')  && <TemplatesTab />}</TabsContent>
        <TabsContent value="sequences"  className="mt-5">{visited.has('sequences')  && <SequencesTab />}</TabsContent>
        <TabsContent value="ai-writer"  className="mt-5">{visited.has('ai-writer')  && <AiWriterTab />}</TabsContent>
        <TabsContent value="bulk-send"  className="mt-5">{visited.has('bulk-send')  && <BulkSendTab />}</TabsContent>
        <TabsContent value="history"    className="mt-5">{visited.has('history')    && <HistoryTab />}</TabsContent>
      </Tabs>
    </div>
  );
}
