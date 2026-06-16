'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Trash2, GripVertical, Sparkles, Loader2, Check, X, ExternalLink } from 'lucide-react';
import { formatCurrency, cn } from '@/lib/utils';
import { useDeleteDeal } from '@/hooks/useDeals';
import api from '@/lib/api';

interface DealCardProps {
  deal: any;
}

export function DealCard({ deal }: DealCardProps) {
  const router = useRouter();
  const deleteDeal = useDeleteDeal();
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const isClosed = deal.stage === 'closed_won' || deal.stage === 'closed_lost';

  const STAGE_BORDER: Record<string, string> = {
    discovery:   'border-l-blue-400',
    proposal:    'border-l-yellow-400',
    negotiation: 'border-l-purple-400',
    closed_won:  'border-l-green-400',
    closed_lost: 'border-l-red-400',
  };

  async function runAnalysis() {
    setShowAnalysis(true);
    if (analysis) return;
    setAnalyzing(true);
    try {
      const { data } = await api.post(`/ai/deals/${deal.id}/analyze`);
      setAnalysis(data);
    } catch { setAnalysis({ error: true }); }
    finally { setAnalyzing(false); }
  }
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: deal.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const initials = deal.lead
    ? `${deal.lead.firstName?.charAt(0) ?? ''}${deal.lead.lastName?.charAt(0) ?? ''}`
    : '?';

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn('bg-card border border-border border-l-4 rounded-lg p-3 space-y-2.5 cursor-default select-none shadow-sm hover:shadow-md transition-shadow', STAGE_BORDER[deal.stage] ?? '')}
    >
      {/* Top row — drag handle + menu */}
      <div className="flex items-center justify-between">
        <button
          {...attributes}
          {...listeners}
          className="text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing p-0.5 rounded"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger className="h-6 w-6 inline-flex items-center justify-center rounded hover:bg-accent transition-colors text-muted-foreground">
            <MoreHorizontal className="h-3.5 w-3.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => router.push(`/pipeline/${deal.id}`)}>
              <ExternalLink className="h-4 w-4 mr-2" /> View detail
            </DropdownMenuItem>
            {isClosed && (
              <DropdownMenuItem onClick={runAnalysis}>
                <Sparkles className="h-4 w-4 mr-2 text-primary" /> AI Analysis
              </DropdownMenuItem>
            )}
            <DropdownMenuItem className="text-destructive" onClick={() => deleteDeal.mutate(deal.id)}>
              <Trash2 className="h-4 w-4 mr-2" /> Delete deal
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Deal title */}
      <p className="text-sm font-medium text-foreground leading-snug">{deal.title}</p>

      {/* Lead info */}
      {deal.lead && (
        <div className="flex items-center gap-2">
          <div className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary flex-shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-xs text-foreground truncate">
              {deal.lead.firstName} {deal.lead.lastName}
            </p>
            {deal.lead.company && (
              <p className="text-xs text-muted-foreground truncate">{deal.lead.company}</p>
            )}
          </div>
        </div>
      )}

      {/* Value + probability */}
      <div className="flex items-center justify-between pt-0.5">
        <span className="text-sm font-semibold text-foreground">
          {formatCurrency(Number(deal.value), deal.currency ?? 'INR')}
        </span>
        {deal.probability > 0 && (
          <span className="text-xs text-muted-foreground">{deal.probability}%</span>
        )}
      </div>

      {/* Probability bar */}
      {deal.probability > 0 && (
        <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${deal.probability}%` }} />
        </div>
      )}

      {/* AI Analysis dialog */}
      <Dialog open={showAnalysis} onOpenChange={setShowAnalysis}>
        <DialogContent className="sm:max-w-md" onClick={(e) => e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              AI Deal Analysis — {deal.stage === 'closed_won' ? 'Why We Won' : 'Why We Lost'}
            </DialogTitle>
          </DialogHeader>
          {analyzing ? (
            <div className="flex items-center justify-center py-8 gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Analysing deal history...
            </div>
          ) : analysis?.error ? (
            <div className="py-4 space-y-3">
              <p className="text-sm text-muted-foreground">
                AI analysis is unavailable. This feature requires a <code className="bg-muted px-1 rounded text-xs">GEMINI_API_KEY</code> environment variable on the server.
              </p>
              <Button size="sm" variant="outline" onClick={() => { setAnalysis(null); runAnalysis(); }}>
                Try again
              </Button>
            </div>
          ) : analysis ? (
            <div className="space-y-4 pt-1">
              <div className="space-y-2">
                {analysis.reasons?.map((reason: string, i: number) => (
                  <div key={i} className="flex items-start gap-2">
                    {deal.stage === 'closed_won'
                      ? <Check className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                      : <X className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />}
                    <p className="text-sm text-foreground">{reason}</p>
                  </div>
                ))}
              </div>
              {analysis.recommendation && (
                <div className="rounded-lg bg-primary/5 border border-primary/20 px-3 py-2">
                  <p className="text-xs font-semibold text-primary mb-1">Recommendation</p>
                  <p className="text-xs text-foreground">{analysis.recommendation}</p>
                </div>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
