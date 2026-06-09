'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Trash2, Copy, ExternalLink, ToggleLeft, ToggleRight, Eye, Pencil } from 'lucide-react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { formatDate } from '@/lib/utils';

const FIELD_TYPES = [
  { value: 'text', label: 'Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'textarea', label: 'Long text' },
  { value: 'select', label: 'Dropdown' },
];

const LEAD_FIELD_MAP = [
  { value: 'firstName', label: 'First Name' },
  { value: 'lastName', label: 'Last Name' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'company', label: 'Company' },
  { value: 'title', label: 'Job Title' },
  { value: 'notes', label: 'Message / Notes' },
  { value: 'location', label: 'Location' },
];

interface FormField {
  id: string;
  name: string;
  label: string;
  type: string;
  leadField: string;
  required: boolean;
  placeholder?: string;
}

interface LeadFormData {
  id: string;
  name: string;
  fields: FormField[];
  isActive: boolean;
  createdAt: string;
}

function generateId() {
  return Math.random().toString(36).slice(2, 9);
}

const defaultFields: FormField[] = [
  { id: generateId(), name: 'firstName', label: 'First Name', type: 'text', leadField: 'firstName', required: true, placeholder: 'John' },
  { id: generateId(), name: 'email', label: 'Email', type: 'email', leadField: 'email', required: true, placeholder: 'john@company.com' },
  { id: generateId(), name: 'company', label: 'Company', type: 'text', leadField: 'company', required: false, placeholder: 'Your company' },
  { id: generateId(), name: 'message', label: 'Message', type: 'textarea', leadField: 'notes', required: false, placeholder: 'How can we help?' },
];

export default function FormsPage() {
  const qc = useQueryClient();
  const router = useRouter();
  const [showBuilder, setShowBuilder] = useState(false);
  const [editForm, setEditForm] = useState<LeadFormData | null>(null);
  const [formName, setFormName] = useState('');
  const [fields, setFields] = useState<FormField[]>(defaultFields);
  const [embedId, setEmbedId] = useState<string | null>(null);

  const { data: forms = [], isLoading } = useQuery({
    queryKey: ['forms'],
    queryFn: async () => { const { data } = await api.get('/forms'); return data as LeadFormData[]; },
  });

  const createForm = useMutation({
    mutationFn: async (body: any) => { const { data } = await api.post('/forms', body); return data; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['forms'] }); setShowBuilder(false); resetBuilder(); },
  });

  const updateForm = useMutation({
    mutationFn: async ({ id, ...body }: any) => { const { data } = await api.put(`/forms/${id}`, body); return data; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['forms'] }); setShowBuilder(false); resetBuilder(); },
  });

  const deleteForm = useMutation({
    mutationFn: async (id: string) => { await api.delete(`/forms/${id}`); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['forms'] }),
  });

  function resetBuilder() {
    setFormName('');
    setFields(defaultFields.map(f => ({ ...f, id: generateId() })));
    setEditForm(null);
  }

  function openEdit(form: LeadFormData) {
    setEditForm(form);
    setFormName(form.name);
    setFields(form.fields);
    setShowBuilder(true);
  }

  function addField() {
    setFields(prev => [...prev, {
      id: generateId(), name: `field_${generateId()}`, label: 'New Field',
      type: 'text', leadField: 'notes', required: false,
    }]);
  }

  function removeField(id: string) {
    setFields(prev => prev.filter(f => f.id !== id));
  }

  function updateField(id: string, key: keyof FormField, value: string | boolean) {
    setFields(prev => prev.map(f => f.id === id ? { ...f, [key]: value } : f));
  }

  function handleSave() {
    if (!formName.trim()) return;
    const payload = { name: formName, fields };
    if (editForm) {
      updateForm.mutate({ id: editForm.id, ...payload });
    } else {
      createForm.mutate(payload);
    }
  }

  const apiUrl = typeof window !== 'undefined' ? `${window.location.protocol}//${window.location.hostname}:4000` : '';

  function getEmbedCode(formId: string) {
    return `<script>
  (function() {
    var s = document.createElement('script');
    s.src = '${apiUrl}/api/v1/forms/${formId}/embed.js';
    document.head.appendChild(s);
  })();
</script>
<div id="bdcrm-form-${formId}"></div>`;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Lead Forms</h1>
          <p className="text-sm text-muted-foreground">Embed forms on your website to capture leads automatically</p>
        </div>
        <Button onClick={() => { resetBuilder(); setShowBuilder(true); }}>
          <Plus className="h-4 w-4 mr-2" /> Create form
        </Button>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading forms...</p>}

      {!isLoading && forms.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center space-y-3">
          <p className="text-muted-foreground">No forms yet</p>
          <p className="text-sm text-muted-foreground">Create your first lead capture form and embed it on your website</p>
          <Button onClick={() => { resetBuilder(); setShowBuilder(true); }} variant="outline">
            <Plus className="h-4 w-4 mr-2" /> Create form
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {forms.map((form) => (
          <div key={form.id} className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold text-foreground">{form.name}</p>
                <p className="text-xs text-muted-foreground">{form.fields.length} fields · Created {formatDate(form.createdAt)}</p>
              </div>
              <Badge variant="outline" className={form.isActive ? 'text-green-700 border-green-300' : 'text-muted-foreground'}>
                {form.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {form.fields.slice(0, 4).map((f) => (
                <span key={f.id} className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground">{f.label}</span>
              ))}
              {form.fields.length > 4 && <span className="text-xs text-muted-foreground">+{form.fields.length - 4} more</span>}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Button size="sm" variant="outline" onClick={() => router.push(`/forms/${form.id}`)} className="flex-1">
                <Eye className="h-3.5 w-3.5 mr-1.5" /> View
              </Button>
              <Button size="sm" variant="outline" onClick={() => openEdit(form)} title="Edit">
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEmbedId(form.id)} title="Copy embed code">
                <Copy className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" variant="outline" onClick={() => window.open(`/f/${form.id}`, '_blank')} title="Open public form">
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => deleteForm.mutate(form.id)} title="Delete">
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Embed code dialog */}
      <Dialog open={!!embedId} onOpenChange={(o) => !o && setEmbedId(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Embed code</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Paste this code into your website's HTML where you want the form to appear:</p>
            <pre className="bg-muted rounded-lg p-4 text-xs overflow-x-auto whitespace-pre-wrap">
              {embedId ? getEmbedCode(embedId) : ''}
            </pre>
            <Button className="w-full" onClick={() => { if (embedId) navigator.clipboard.writeText(getEmbedCode(embedId)); }}>
              <Copy className="h-4 w-4 mr-2" /> Copy to clipboard
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Form builder dialog */}
      <Dialog open={showBuilder} onOpenChange={(o) => !o && setShowBuilder(false)}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editForm ? 'Edit form' : 'Create form'}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Form name *</Label>
              <Input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="e.g. Contact Us, Get a Quote" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Fields</Label>
                <Button size="sm" variant="outline" onClick={addField}>
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add field
                </Button>
              </div>

              <div className="space-y-2">
                {fields.map((field) => (
                  <div key={field.id} className="rounded-lg border border-border p-3 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Label</Label>
                        <Input value={field.label} onChange={(e) => updateField(field.id, 'label', e.target.value)} className="h-8 text-sm" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Maps to lead field</Label>
                        <Select value={field.leadField} onValueChange={(v) => updateField(field.id, 'leadField', v)}>
                          <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {LEAD_FIELD_MAP.map((f) => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 items-center">
                      <div className="space-y-1">
                        <Label className="text-xs">Type</Label>
                        <Select value={field.type} onValueChange={(v) => updateField(field.id, 'type', v)}>
                          <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {FIELD_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Placeholder</Label>
                        <Input value={field.placeholder ?? ''} onChange={(e) => updateField(field.id, 'placeholder', e.target.value)} className="h-8 text-sm" />
                      </div>
                      <div className="flex items-end gap-2 pb-0.5">
                        <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                          <input type="checkbox" checked={field.required} onChange={(e) => updateField(field.id, 'required', e.target.checked)} className="rounded" />
                          Required
                        </label>
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive ml-auto" onClick={() => removeField(field.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => setShowBuilder(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={!formName.trim() || createForm.isPending || updateForm.isPending}>
                {createForm.isPending || updateForm.isPending ? 'Saving...' : editForm ? 'Save changes' : 'Create form'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
