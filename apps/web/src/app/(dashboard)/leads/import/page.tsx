'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Upload, FileSpreadsheet, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { useUploadFile, useGetPreview, useConfirmImport, useImportStatus, useImportHistory } from '@/hooks/useImport';
import { formatDate } from '@/lib/utils';
import { cn } from '@/lib/utils';

const LEAD_FIELDS = [
  { value: 'skip', label: '— Skip this column —' },
  { value: 'firstName', label: 'First Name' },
  { value: 'lastName', label: 'Last Name' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'company', label: 'Company' },
  { value: 'title', label: 'Job Title' },
  { value: 'industry', label: 'Industry' },
  { value: 'source', label: 'Source' },
  { value: 'status', label: 'Status' },
  { value: 'score', label: 'Score' },
  { value: 'notes', label: 'Notes' },
  { value: 'website', label: 'Website' },
  { value: 'linkedinUrl', label: 'LinkedIn URL' },
  { value: 'location', label: 'Location / City' },
  { value: 'country', label: 'Country' },
];

type Step = 'upload' | 'map' | 'processing' | 'done';

export default function ImportPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('upload');
  const [importId, setImportId] = useState<string | null>(null);
  const [filename, setFilename] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [preview, setPreview] = useState<Record<string, string>[]>([]);
  const [mappings, setMappings] = useState<Record<string, string>>({});
  const [duplicateAction, setDuplicateAction] = useState('skip');
  const [dragOver, setDragOver] = useState(false);

  const uploadFile = useUploadFile();
  const getPreview = useGetPreview();
  const confirmImport = useConfirmImport();
  const { data: status } = useImportStatus(importId, step === 'processing');
  const { data: history = [] } = useImportHistory();

  // Auto advance when processing completes
  if (step === 'processing' && status?.status === 'completed') {
    setTimeout(() => setStep('done'), 100);
  }

  async function handleFile(file: File) {
    if (!file) return;
    setFilename(file.name);
    try {
      const result = await uploadFile.mutateAsync(file);
      setImportId(result.importId);
      const previewData = await getPreview.mutateAsync(result.importId);
      setHeaders(previewData.headers);
      setPreview(previewData.preview);
      setMappings(previewData.suggestedMappings);
      setStep('map');
    } catch {}
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  async function handleConfirm() {
    if (!importId) return;
    const activeMappings = Object.fromEntries(
      Object.entries(mappings).filter(([, v]) => v && v !== 'skip')
    );
    try {
      await confirmImport.mutateAsync({ importId, mappings: activeMappings, duplicateAction });
      setStep('processing');
    } catch {}
  }

  const steps = [
    { id: 'upload', label: 'Upload' },
    { id: 'map', label: 'Map fields' },
    { id: 'processing', label: 'Import' },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.push('/leads')}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Leads
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Import leads</h1>
          <p className="text-sm text-muted-foreground">Upload a CSV or Excel file to bulk-add leads</p>
        </div>
      </div>

      {/* Step indicator */}
      {step !== 'done' && (
        <div className="flex items-center gap-2">
          {steps.map((s, i) => (
            <div key={s.id} className="flex items-center gap-2">
              <div className={cn(
                'h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold',
                step === s.id ? 'bg-primary text-primary-foreground' :
                steps.indexOf(steps.find(x => x.id === step)!) > i ? 'bg-green-500 text-white' : 'bg-muted text-muted-foreground'
              )}>
                {i + 1}
              </div>
              <span className={cn('text-sm', step === s.id ? 'font-medium text-foreground' : 'text-muted-foreground')}>
                {s.label}
              </span>
              {i < steps.length - 1 && <div className="h-px w-8 bg-border" />}
            </div>
          ))}
        </div>
      )}

      {/* Step 1 — Upload */}
      {step === 'upload' && (
        <div className="space-y-4">
          <div
            onDrop={handleDrop}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            className={cn(
              'border-2 border-dashed rounded-xl p-12 text-center transition-colors cursor-pointer',
              dragOver ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-muted/40'
            )}
            onClick={() => document.getElementById('file-input')?.click()}
          >
            <input
              id="file-input"
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            />
            {uploadFile.isPending || getPreview.isPending ? (
              <div className="space-y-2">
                <Loader2 className="h-10 w-10 mx-auto text-primary animate-spin" />
                <p className="text-sm text-muted-foreground">Reading file...</p>
              </div>
            ) : (
              <div className="space-y-3">
                <Upload className="h-10 w-10 mx-auto text-muted-foreground" />
                <div>
                  <p className="font-medium text-foreground">Drop your file here or click to browse</p>
                  <p className="text-sm text-muted-foreground mt-1">CSV or Excel · Max 10,000 rows · 50MB</p>
                </div>
              </div>
            )}
          </div>

          {(uploadFile.error || getPreview.error) && (
            <div className="flex items-center gap-2 text-sm text-destructive p-3 bg-destructive/10 rounded-lg">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              {(uploadFile.error as any)?.response?.data?.error ?? 'Upload failed. Please try again.'}
            </div>
          )}

          {/* Import history */}
          {history.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-4 space-y-3">
              <p className="text-sm font-medium text-foreground">Recent imports</p>
              <div className="space-y-2">
                {history.slice(0, 5).map((h: any) => (
                  <div key={h.id} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
                      <span className="text-foreground truncate max-w-[200px]">{h.filename}</span>
                    </div>
                    <div className="flex items-center gap-3 text-muted-foreground">
                      <span className={cn(
                        'capitalize px-2 py-0.5 rounded-full text-xs font-medium',
                        h.status === 'completed' ? 'bg-green-100 text-green-700' :
                        h.status === 'failed' ? 'bg-red-100 text-red-700' :
                        'bg-yellow-100 text-yellow-700'
                      )}>
                        {h.status}
                      </span>
                      {h.status === 'completed' && <span>{h.successRows} imported</span>}
                      <span>{formatDate(h.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Step 2 — Map fields */}
      {step === 'map' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border bg-muted/40">
              <p className="text-sm font-medium text-foreground">
                Map columns from <span className="font-semibold">{filename}</span> to lead fields
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">We auto-detected mappings — review and adjust if needed</p>
            </div>

            <div className="divide-y divide-border">
              {headers.map((header) => (
                <div key={header} className="flex items-center gap-4 px-4 py-3">
                  <div className="w-40 flex-shrink-0">
                    <p className="text-sm font-medium text-foreground truncate">{header}</p>
                    {preview[0]?.[header] && (
                      <p className="text-xs text-muted-foreground truncate">{preview[0][header]}</p>
                    )}
                  </div>
                  <div className="text-muted-foreground text-sm">→</div>
                  <div className="flex-1">
                    <Select
                      value={mappings[header] ?? 'skip'}
                      onValueChange={(v) => setMappings((prev) => ({ ...prev, [header]: v }))}
                    >
                      <SelectTrigger className="h-8 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {LEAD_FIELDS.map((f) => (
                          <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Duplicate action */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-2">
            <p className="text-sm font-medium text-foreground">When a duplicate is found</p>
            <div className="flex gap-2">
              {[
                { value: 'skip', label: 'Skip duplicate' },
                { value: 'overwrite', label: 'Overwrite existing' },
                { value: 'create', label: 'Create anyway' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setDuplicateAction(opt.value)}
                  className={cn(
                    'px-3 py-1.5 text-sm rounded-lg border transition-colors',
                    duplicateAction === opt.value
                      ? 'border-primary bg-primary/10 text-primary font-medium'
                      : 'border-border text-muted-foreground hover:border-primary/50'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setStep('upload')}>Back</Button>
            <Button onClick={handleConfirm} disabled={confirmImport.isPending}>
              {confirmImport.isPending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Starting...</> : 'Start import'}
            </Button>
          </div>
        </div>
      )}

      {/* Step 3 — Processing */}
      {step === 'processing' && (
        <div className="rounded-xl border border-border bg-card p-8 text-center space-y-4">
          <Loader2 className="h-10 w-10 mx-auto text-primary animate-spin" />
          <div>
            <p className="font-medium text-foreground">Importing leads...</p>
            <p className="text-sm text-muted-foreground mt-1">
              {status?.totalRows ? `Processing ${status.totalRows} rows` : 'Processing your file'}
            </p>
          </div>
          {status?.successRows > 0 && (
            <p className="text-sm text-muted-foreground">{status.successRows} leads imported so far</p>
          )}
        </div>
      )}

      {/* Step 4 — Done */}
      {step === 'done' && status && (
        <div className="rounded-xl border border-border bg-card p-8 text-center space-y-4">
          <CheckCircle2 className="h-12 w-12 mx-auto text-green-500" />
          <div>
            <p className="text-xl font-bold text-foreground">Import complete</p>
            <p className="text-sm text-muted-foreground mt-1">{filename}</p>
          </div>
          <div className="grid grid-cols-3 gap-4 max-w-xs mx-auto">
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">{status.successRows}</p>
              <p className="text-xs text-muted-foreground">Imported</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-yellow-600">{status.skippedRows}</p>
              <p className="text-xs text-muted-foreground">Skipped</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-red-600">{status.errorRows}</p>
              <p className="text-xs text-muted-foreground">Errors</p>
            </div>
          </div>
          <div className="flex justify-center gap-3 pt-2">
            <Button variant="outline" onClick={() => { setStep('upload'); setImportId(null); setFilename(''); }}>
              Import another
            </Button>
            <Button onClick={() => router.push('/leads')}>
              View leads
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
