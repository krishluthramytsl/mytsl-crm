'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useTemplate, useUpdateTemplate, useDeleteTemplate } from '@/hooks/useTemplates';
import { formatDate, formatRelativeTime } from '@/lib/utils';
import {
  ArrowLeft, Pencil, Trash2, Copy, Check, Mail, FileText, Tag,
  Send, Sparkles,
} from 'lucide-react';

export default function TemplateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: template, isLoading } = useTemplate(id);
  const updateTemplate = useUpdateTemplate();
  const deleteTemplate = useDeleteTemplate();

  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', subject: '', body: '', tagInput: '', tags: [] as string[] });
  const [copied, setCopied] = useState(false);

  const variables = template
    ? Array.from(new Set([...template.body.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]!)))
    : [];

  function openEdit() {
    if (!template) return;
    setEditForm({ name: template.name, subject: template.subject, body: template.body, tagInput: '', tags: template.tags });
    setShowEdit(true);
  }

  async function handleDelete() {
    if (!confirm('Delete this template? This cannot be undone.')) return;
    await deleteTemplate.mutateAsync(id);
    router.push('/outreach');
  }

  function copyAll() {
    if (!template) return;
    navigator.clipboard.writeText(`Subject: ${template.subject}\n\n${template.body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function addTag(raw: string) {
    const t = raw.trim().toLowerCase();
    if (t && !editForm.tags.includes(t)) {
      setEditForm((p) => ({ ...p, tags: [...p.tags, t], tagInput: '' }));
    } else {
      setEditForm((p) => ({ ...p, tagInput: '' }));
    }
  }

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading…</div>;
  if (!template) return (
    <div className="p-8 text-center space-y-3">
      <p className="text-muted-foreground">Template not found</p>
      <Button variant="outline" onClick={() => router.push('/outreach')}>Back to outreach</Button>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Nav */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => router.push('/outreach')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to outreach
        </Button>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={copyAll}>
            {copied
              ? <><Check className="h-3.5 w-3.5 mr-1.5 text-green-600" />Copied</>
              : <><Copy className="h-3.5 w-3.5 mr-1.5" />Copy all</>}
          </Button>
          <Button size="sm" variant="outline" onClick={openEdit}>
            <Pencil className="h-3.5 w-3.5 mr-1.5" /> Edit
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="text-destructive border-destructive/30 hover:bg-destructive/5"
            onClick={handleDelete}
          >
            <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete
          </Button>
        </div>
      </div>

      {/* Header card */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
            <FileText className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-foreground">{template.name}</h1>
            <p className="text-xs text-muted-foreground mt-1">
              Created {formatDate(template.createdAt)} · Updated {formatRelativeTime(template.updatedAt)}
            </p>
            {template.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {template.tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="text-xs flex items-center gap-1">
                    <Tag className="h-2.5 w-2.5" /> {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Subject */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
          <Mail className="h-3.5 w-3.5" /> Subject line
        </p>
        <p className="text-sm font-medium text-foreground bg-muted/40 rounded-lg px-3 py-2.5 border border-border">
          {template.subject}
        </p>
      </div>

      {/* Body */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <p className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Send className="h-4 w-4 text-muted-foreground" /> Email body
          </p>
          <Button size="sm" variant="ghost" onClick={copyAll} className="h-7 text-xs text-muted-foreground">
            {copied ? <Check className="h-3.5 w-3.5 mr-1 text-green-600" /> : <Copy className="h-3.5 w-3.5 mr-1" />}
            Copy all
          </Button>
        </div>
        <div className="p-5">
          <pre className="text-sm text-foreground whitespace-pre-wrap font-sans leading-relaxed">
            {template.body}
          </pre>
        </div>
      </div>

      {/* Variables */}
      {variables.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" /> Personalization variables
          </p>
          <div className="flex flex-wrap gap-2">
            {variables.map((v) => (
              <code
                key={v}
                className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-md font-mono border border-primary/20"
              >
                {`{{${v}}}`}
              </code>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            These placeholders are automatically replaced with each lead's data when sending.
          </p>
        </div>
      )}

      {/* Edit dialog */}
      <Dialog open={showEdit} onOpenChange={(o) => !o && setShowEdit(false)}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit template</DialogTitle></DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await updateTemplate.mutateAsync({ id, name: editForm.name, subject: editForm.subject, body: editForm.body, tags: editForm.tags });
              setShowEdit(false);
            }}
            className="space-y-4 pt-2"
          >
            <div className="space-y-1.5">
              <Label>Name *</Label>
              <Input
                value={editForm.name}
                onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Subject *</Label>
              <Input
                value={editForm.subject}
                onChange={(e) => setEditForm((p) => ({ ...p, subject: e.target.value }))}
                placeholder="e.g. Quick question about {{company}}"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Body *</Label>
              <Textarea
                value={editForm.body}
                onChange={(e) => setEditForm((p) => ({ ...p, body: e.target.value }))}
                rows={9}
                placeholder="Hi {{firstName}}, ..."
                required
              />
              <p className="text-xs text-muted-foreground">{'Use {{firstName}}, {{lastName}}, {{company}}, {{title}} for personalization'}</p>
            </div>
            <div className="space-y-1.5">
              <Label>Tags</Label>
              <div className="flex flex-wrap gap-1.5 mb-1.5">
                {editForm.tags.map((tag) => (
                  <span key={tag} className="flex items-center gap-1 text-xs bg-muted px-2 py-0.5 rounded-full border border-border">
                    {tag}
                    <button
                      type="button"
                      onClick={() => setEditForm((p) => ({ ...p, tags: p.tags.filter((t) => t !== tag) }))}
                      className="text-muted-foreground hover:text-foreground ml-0.5"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <Input
                value={editForm.tagInput}
                onChange={(e) => setEditForm((p) => ({ ...p, tagInput: e.target.value }))}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(editForm.tagInput); } }}
                placeholder="Add tag and press Enter"
                className="text-sm"
              />
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <Button type="button" variant="outline" onClick={() => setShowEdit(false)}>Cancel</Button>
              <Button type="submit" disabled={updateTemplate.isPending}>
                {updateTemplate.isPending ? 'Saving…' : 'Save changes'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
