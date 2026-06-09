'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSignature, useSendSignature, useDeleteSignature } from '@/hooks/useSignatures';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatDate, formatRelativeTime, cn } from '@/lib/utils';
import {
  ArrowLeft, PenLine, Send, Trash2, Copy, Building2,
  User, CheckCircle, Clock, Eye, ChevronRight,
} from 'lucide-react';

const STATUS_CFG: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
  draft:    { label: 'Draft',    className: 'bg-gray-50 text-gray-600 border-gray-200',     icon: <Clock className="h-3.5 w-3.5" /> },
  sent:     { label: 'Sent',     className: 'bg-blue-50 text-blue-600 border-blue-200',     icon: <Send className="h-3.5 w-3.5" /> },
  viewed:   { label: 'Viewed',   className: 'bg-yellow-50 text-yellow-600 border-yellow-200', icon: <Eye className="h-3.5 w-3.5" /> },
  signed:   { label: 'Signed',   className: 'bg-green-50 text-green-700 border-green-200',  icon: <CheckCircle className="h-3.5 w-3.5" /> },
  declined: { label: 'Declined', className: 'bg-red-50 text-red-600 border-red-200',        icon: <CheckCircle className="h-3.5 w-3.5" /> },
};

export default function SignatureDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: sig, isLoading } = useSignature(id);
  const sendSig   = useSendSignature();
  const deleteSig = useDeleteSignature();
  const [sentLink, setSentLink] = useState<string | null>(null);
  const [copied,   setCopied]   = useState(false);

  async function handleSend() {
    const result = await sendSig.mutateAsync(id);
    if ((result as any).signUrl) setSentLink((result as any).signUrl);
  }

  async function handleDelete() {
    if (!confirm('Delete this signature request? This cannot be undone.')) return;
    await deleteSig.mutateAsync(id);
    router.push('/signatures');
  }

  function copyLink() {
    if (!sig?.token) return;
    navigator.clipboard.writeText(`${window.location.origin}/sign/${sig.token}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading…</div>;
  if (!sig) return (
    <div className="p-8 text-center space-y-3">
      <p className="text-muted-foreground">Signature request not found</p>
      <Button variant="outline" onClick={() => router.push('/signatures')}>Back to signatures</Button>
    </div>
  );

  const cfg = STATUS_CFG[sig.status] ?? STATUS_CFG['draft']!;
  const signUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/sign/${sig.token}`;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => router.push('/signatures')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to signatures
        </Button>
        <div className="flex items-center gap-2">
          {sig.status === 'draft' && (
            <Button size="sm" onClick={handleSend} disabled={sendSig.isPending}>
              <Send className="h-3.5 w-3.5 mr-1.5" /> {sendSig.isPending ? 'Sending…' : 'Send request'}
            </Button>
          )}
          {['sent', 'viewed'].includes(sig.status) && (
            <Button size="sm" variant="outline" onClick={copyLink}>
              <Copy className="h-3.5 w-3.5 mr-1.5" /> {copied ? 'Copied!' : 'Copy link'}
            </Button>
          )}
          <Button size="sm" variant="outline" className="text-destructive border-destructive/30" onClick={handleDelete}>
            <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete
          </Button>
        </div>
      </div>

      {/* Sent link banner */}
      {sentLink && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 flex items-center gap-4">
          <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
          <p className="flex-1 text-sm text-green-800 truncate">Signature request sent: <span className="font-mono text-xs">{sentLink}</span></p>
          <Button size="sm" variant="outline" className="border-green-300 flex-shrink-0" onClick={() => navigator.clipboard.writeText(sentLink)}>
            <Copy className="h-3.5 w-3.5 mr-1" /> Copy
          </Button>
        </div>
      )}

      {/* Header card */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-5">
        <div className="flex items-start gap-4">
          <div className={cn('h-12 w-12 rounded-xl flex items-center justify-center flex-shrink-0', sig.status === 'signed' ? 'bg-green-100' : 'bg-primary/10')}>
            <PenLine className={cn('h-6 w-6', sig.status === 'signed' ? 'text-green-600' : 'text-primary')} />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-foreground">{sig.title}</h1>
            <p className="text-sm text-muted-foreground mt-0.5">#{id.slice(-8).toUpperCase()}</p>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="outline" className={cn('text-xs flex items-center gap-1', cfg.className)}>
                {cfg.icon} {cfg.label}
              </Badge>
            </div>
          </div>
        </div>

        {/* Signer info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Signer</p>
            <p className="text-sm font-semibold text-foreground">{sig.signerName}</p>
            <p className="text-xs text-muted-foreground">{sig.signerEmail}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Sign URL</p>
            {sig.token ? (
              <p className="text-xs font-mono text-muted-foreground truncate">{signUrl}</p>
            ) : <p className="text-sm text-muted-foreground">—</p>}
          </div>
        </div>

        {/* Timeline */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-border text-sm">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Created</p>
            <p className="font-medium">{formatDate(sig.createdAt)}</p>
          </div>
          {sig.sentAt && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Sent</p>
              <p className="font-medium">{formatDate(sig.sentAt)}</p>
            </div>
          )}
          {sig.viewedAt && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Viewed</p>
              <p className="font-medium">{formatDate(sig.viewedAt)}</p>
            </div>
          )}
          {sig.signedAt && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Signed</p>
              <p className="font-medium text-green-600">{formatDate(sig.signedAt)}</p>
            </div>
          )}
          {sig.declinedAt && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Declined</p>
              <p className="font-medium text-destructive">{formatDate(sig.declinedAt)}</p>
            </div>
          )}
        </div>

        {sig.declineReason && (
          <div className="pt-4 border-t border-border">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Decline reason</p>
            <p className="text-sm text-muted-foreground">{sig.declineReason}</p>
          </div>
        )}

        {/* Signature image */}
        {sig.signatureData && (
          <div className="pt-4 border-t border-border">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Signature</p>
            <div className="border border-border rounded-lg p-3 bg-white inline-block">
              <img src={sig.signatureData} alt="Signature" className="max-h-20 max-w-xs" />
            </div>
          </div>
        )}
      </div>

      {/* Linked lead */}
      {(sig as any).lead && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border">
            <p className="text-sm font-semibold text-foreground flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" /> Linked Lead
            </p>
          </div>
          <div
            className="flex items-center gap-4 px-5 py-4 hover:bg-muted/30 cursor-pointer transition-colors"
            onClick={() => router.push(`/leads/${(sig as any).leadId}`)}
          >
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary flex-shrink-0">
              {(sig as any).lead.firstName?.charAt(0)}{(sig as any).lead.lastName?.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">{(sig as any).lead.firstName} {(sig as any).lead.lastName}</p>
              {(sig as any).lead.company && (
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <Building2 className="h-3 w-3" /> {(sig as any).lead.company}
                </p>
              )}
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          </div>
        </div>
      )}
    </div>
  );
}
