'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatDate, cn } from '@/lib/utils';
import {
  ArrowLeft, Copy, ExternalLink, Check, Trash2, Globe,
  ToggleLeft, ToggleRight, FileText, Mail, Phone, AlignLeft,
  ChevronDown, Hash,
} from 'lucide-react';

const FIELD_ICON: Record<string, React.ReactNode> = {
  text:     <FileText className="h-3.5 w-3.5" />,
  email:    <Mail className="h-3.5 w-3.5" />,
  phone:    <Phone className="h-3.5 w-3.5" />,
  textarea: <AlignLeft className="h-3.5 w-3.5" />,
  select:   <ChevronDown className="h-3.5 w-3.5" />,
  number:   <Hash className="h-3.5 w-3.5" />,
};

const FIELD_COLOR: Record<string, string> = {
  text:     'bg-blue-50 text-blue-600',
  email:    'bg-purple-50 text-purple-600',
  phone:    'bg-green-50 text-green-600',
  textarea: 'bg-amber-50 text-amber-600',
  select:   'bg-indigo-50 text-indigo-600',
};

export default function FormDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const [copiedEmbed, setCopiedEmbed] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const { data: form, isLoading } = useQuery({
    queryKey: ['form', id],
    queryFn: async () => {
      const { data } = await api.get(`/forms/${id}`);
      return data as any;
    },
    enabled: !!id,
  });

  const toggleActive = useMutation({
    mutationFn: async () => {
      const { data } = await api.put(`/forms/${id}`, {
        name: form?.name,
        fields: form?.fields,
        isActive: !form?.isActive,
      });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['form', id] });
      qc.invalidateQueries({ queryKey: ['forms'] });
    },
  });

  const deleteForm = useMutation({
    mutationFn: async () => { await api.delete(`/forms/${id}`); },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['forms'] });
      router.push('/forms');
    },
  });

  const apiUrl = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:4000`
    : 'http://localhost:4000';

  const publicUrl = `${apiUrl}/f/${id}`;
  const embedCode = `<script>
(function() {
  var s = document.createElement('script');
  s.src = '${apiUrl}/api/v1/forms/${id}/embed.js';
  document.head.appendChild(s);
})();
</script>
<div id="bdcrm-form-${id}"></div>`;

  function copyEmbed() {
    navigator.clipboard.writeText(embedCode);
    setCopiedEmbed(true);
    setTimeout(() => setCopiedEmbed(false), 2000);
  }

  function copyUrl() {
    navigator.clipboard.writeText(publicUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  }

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading…</div>;
  if (!form) return (
    <div className="p-8 text-center space-y-3">
      <p className="text-muted-foreground">Form not found</p>
      <Button variant="outline" onClick={() => router.push('/forms')}>Back to forms</Button>
    </div>
  );

  const fields: any[] = form.fields ?? [];

  return (
    <div className="space-y-5">
      {/* Nav */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => router.push('/forms')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to forms
        </Button>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => toggleActive.mutate()}
            disabled={toggleActive.isPending}
          >
            {form.isActive
              ? <><ToggleRight className="h-3.5 w-3.5 mr-1.5 text-green-600" />Deactivate</>
              : <><ToggleLeft className="h-3.5 w-3.5 mr-1.5" />Activate</>}
          </Button>
          <Button size="sm" variant="outline" onClick={() => window.open(publicUrl, '_blank')}>
            <ExternalLink className="h-3.5 w-3.5 mr-1.5" /> Preview
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="text-destructive border-destructive/30 hover:bg-destructive/5"
            onClick={() => { if (confirm('Delete this form? This cannot be undone.')) deleteForm.mutate(); }}
            disabled={deleteForm.isPending}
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
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-bold text-foreground">{form.name}</h1>
              <Badge
                variant="outline"
                className={cn(
                  'text-xs',
                  form.isActive
                    ? 'text-green-700 border-green-200 bg-green-50'
                    : 'text-gray-600 border-gray-200 bg-gray-50'
                )}
              >
                {form.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {fields.length} field{fields.length !== 1 ? 's' : ''} · Created {formatDate(form.createdAt)}
            </p>
          </div>
        </div>
      </div>

      {/* Fields */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <p className="text-sm font-semibold text-foreground">Form Fields</p>
        </div>

        {/* Visual preview of form */}
        <div className="p-5 space-y-3 bg-muted/20 border-b border-border">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Preview</p>
          {fields.map((field) => (
            <div key={field.id} className="space-y-1">
              <label className="text-xs font-medium text-foreground flex items-center gap-1">
                {field.label}
                {field.required && <span className="text-red-500">*</span>}
              </label>
              {field.type === 'textarea' ? (
                <div className="rounded-md border border-border bg-card px-3 py-2 min-h-[60px] text-xs text-muted-foreground">
                  {field.placeholder || 'Long text field…'}
                </div>
              ) : field.type === 'select' ? (
                <div className="rounded-md border border-border bg-card px-3 py-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{field.placeholder || 'Select an option…'}</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </div>
              ) : (
                <div className="rounded-md border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
                  {field.placeholder || `Enter ${field.label.toLowerCase()}…`}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Field table */}
        <div className="divide-y divide-border">
          {fields.map((field, i) => (
            <div key={field.id} className="flex items-center gap-4 px-5 py-3.5">
              <span className="text-xs text-muted-foreground w-5 flex-shrink-0">{i + 1}</span>
              <div className={cn('h-7 w-7 rounded-lg flex items-center justify-center flex-shrink-0', FIELD_COLOR[field.type] ?? 'bg-muted text-muted-foreground')}>
                {FIELD_ICON[field.type] ?? <FileText className="h-3.5 w-3.5" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-foreground">{field.label}</p>
                  {field.required && <span className="text-xs text-red-500 font-medium">Required</span>}
                </div>
                <p className="text-xs text-muted-foreground">
                  Type: <span className="text-foreground capitalize">{field.type}</span>
                  {' · '}Maps to: <span className="text-foreground font-mono">{field.leadField}</span>
                  {field.placeholder && <> · Placeholder: "{field.placeholder}"</>}
                </p>
              </div>
              <Badge variant="outline" className="text-xs capitalize flex-shrink-0">{field.type}</Badge>
            </div>
          ))}
        </div>
      </div>

      {/* Embed & Share */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <p className="text-sm font-semibold text-foreground">Embed & Share</p>
        </div>
        <div className="p-5 space-y-6">
          {/* Public URL */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5" /> Public URL
            </p>
            <p className="text-xs text-muted-foreground">Share this link directly with prospects to fill out the form.</p>
            <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2.5">
              <code className="flex-1 text-xs text-foreground font-mono truncate">{publicUrl}</code>
              <Button size="sm" variant="outline" onClick={copyUrl} className="flex-shrink-0 h-7">
                {copiedUrl
                  ? <Check className="h-3.5 w-3.5 text-green-600" />
                  : <Copy className="h-3.5 w-3.5" />}
              </Button>
              <Button size="sm" variant="outline" onClick={() => window.open(publicUrl, '_blank')} className="flex-shrink-0 h-7">
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Embed code */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Website Embed Code</p>
            <p className="text-xs text-muted-foreground">
              Paste this into your website's HTML where you want the form to appear:
            </p>
            <div className="relative rounded-lg overflow-hidden">
              <pre className="bg-muted p-4 text-xs overflow-x-auto whitespace-pre-wrap text-foreground font-mono leading-relaxed">
                {embedCode}
              </pre>
              <Button
                size="sm"
                variant="outline"
                onClick={copyEmbed}
                className="absolute top-2 right-2 h-7 bg-card"
              >
                {copiedEmbed
                  ? <><Check className="h-3.5 w-3.5 mr-1 text-green-600" />Copied</>
                  : <><Copy className="h-3.5 w-3.5 mr-1" />Copy</>}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
