'use client';

import { useRef, useState } from 'react';
import { useAttachments, useUploadAttachment, useDeleteAttachment } from '@/hooks/useAttachments';
import { Button } from '@/components/ui/button';
import { formatRelativeTime } from '@/lib/utils';
import { toast } from 'sonner';
import {
  Upload, Trash2, FileText, FileImage, FileSpreadsheet,
  File, Download, Loader2, Paperclip,
} from 'lucide-react';

function fileIcon(mimeType: string) {
  if (mimeType.startsWith('image/'))          return <FileImage className="h-5 w-5 text-blue-500" />;
  if (mimeType === 'application/pdf')          return <FileText className="h-5 w-5 text-red-500" />;
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel'))
                                               return <FileSpreadsheet className="h-5 w-5 text-green-600" />;
  if (mimeType.includes('word'))               return <FileText className="h-5 w-5 text-blue-600" />;
  return <File className="h-5 w-5 text-muted-foreground" />;
}

function fmtSize(bytes: number) {
  if (bytes < 1024)        return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface Props {
  leadId?: string;
  dealId?: string;
}

export function AttachmentsTab({ leadId, dealId }: Props) {
  const { data: files = [], isLoading } = useAttachments({ leadId, dealId });
  const upload   = useUploadAttachment();
  const remove   = useDeleteAttachment();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  async function handleFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    const results = await Promise.allSettled(
      Array.from(list).map(file => upload.mutateAsync({ file, leadId, dealId }))
    );
    const failed = results.filter(r => r.status === 'rejected').length;
    const ok     = results.length - failed;
    if (ok > 0)     toast.success(`${ok} file${ok > 1 ? 's' : ''} uploaded`);
    if (failed > 0) toast.error(`${failed} file${failed > 1 ? 's' : ''} failed`);
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete "${name}"?`)) return;
    try {
      await remove.mutateAsync(id);
      toast.success('File deleted');
    } catch {
      toast.error('Failed to delete file');
    }
  }

  const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); handleFiles(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
          dragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-muted/30'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.jpg,.jpeg,.png,.gif,.webp"
          onChange={e => handleFiles(e.target.files)}
        />
        {upload.isPending ? (
          <Loader2 className="h-8 w-8 text-muted-foreground mx-auto animate-spin" />
        ) : (
          <>
            <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm font-medium text-foreground">Drop files here or click to upload</p>
            <p className="text-xs text-muted-foreground mt-1">PDF, Word, Excel, CSV, images · Max 20 MB each</p>
          </>
        )}
      </div>

      {/* File list */}
      {isLoading ? (
        <div className="space-y-2">
          {[1, 2].map(i => <div key={i} className="h-14 bg-muted animate-pulse rounded-xl" />)}
        </div>
      ) : files.length === 0 ? (
        <div className="text-center py-6 text-sm text-muted-foreground flex flex-col items-center gap-2">
          <Paperclip className="h-6 w-6 opacity-40" />
          No files attached yet
        </div>
      ) : (
        <div className="space-y-2">
          {files.map(file => (
            <div key={file.id} className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 hover:bg-muted/20 transition-colors">
              <div className="flex-shrink-0">{fileIcon(file.mimeType)}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{file.originalName}</p>
                <p className="text-xs text-muted-foreground">
                  {fmtSize(file.size)} · {file.uploadedBy.name} · {formatRelativeTime(file.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <a
                  href={`${apiBase}${file.url}`}
                  download={file.originalName}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  onClick={e => e.stopPropagation()}
                >
                  <Download className="h-4 w-4" />
                </a>
                <button
                  onClick={() => handleDelete(file.id, file.originalName)}
                  className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-red-500 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
