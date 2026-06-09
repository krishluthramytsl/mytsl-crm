'use client';

import { cn } from '@/lib/utils';

const EPC_RATINGS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const;
type EpcRating = (typeof EPC_RATINGS)[number];

const ratingMeta: Record<EpcRating, { label: string; panel: string; bar: string; text: string }> = {
  A: { label: 'Excellent', panel: 'border-emerald-200 bg-emerald-50', bar: 'bg-emerald-600', text: 'text-emerald-800' },
  B: { label: 'Very Good', panel: 'border-lime-200 bg-lime-50', bar: 'bg-lime-600', text: 'text-lime-800' },
  C: { label: 'Good', panel: 'border-yellow-200 bg-yellow-50', bar: 'bg-yellow-500', text: 'text-yellow-800' },
  D: { label: 'Average', panel: 'border-amber-200 bg-amber-50', bar: 'bg-amber-500', text: 'text-amber-800' },
  E: { label: 'Low', panel: 'border-orange-200 bg-orange-50', bar: 'bg-orange-500', text: 'text-orange-800' },
  F: { label: 'Poor', panel: 'border-red-200 bg-red-50', bar: 'bg-red-500', text: 'text-red-800' },
  G: { label: 'Very Poor', panel: 'border-rose-200 bg-rose-50', bar: 'bg-rose-700', text: 'text-rose-900' },
};

function normalizeRating(rating?: string | null): EpcRating | null {
  const candidate = rating?.toUpperCase() as EpcRating | undefined;
  return candidate && EPC_RATINGS.includes(candidate) ? candidate : null;
}

export function EpcRatingBadge({
  rating,
  score,
  size = 'lg',
  className,
}: {
  rating?: string | null;
  score?: number | null;
  size?: 'sm' | 'lg';
  className?: string;
}) {
  const normalized = normalizeRating(rating);

  if (!normalized) {
    return (
      <div className={cn('rounded-lg border bg-slate-50 p-4 text-sm text-muted-foreground', className)}>
        Rating not recorded
      </div>
    );
  }

  const meta = ratingMeta[normalized];
  const compact = size === 'sm';

  return (
    <div className={cn('rounded-lg border', meta.panel, compact ? 'p-3' : 'p-5', className)}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className={cn('font-semibold uppercase tracking-normal', meta.text, compact ? 'text-4xl' : 'text-6xl')}>
            {normalized}
          </div>
          <div className={cn('font-medium', compact ? 'text-xs' : 'text-sm', meta.text)}>{meta.label}</div>
        </div>
        {score !== null && score !== undefined ? (
          <div className="rounded-md border border-white/70 bg-white/80 px-3 py-2 text-right shadow-sm">
            <div className="text-xs text-muted-foreground">Score</div>
            <div className="text-lg font-semibold text-slate-900">{score}</div>
          </div>
        ) : null}
      </div>
      {!compact && (
        <div className="mt-4 space-y-1.5">
          {EPC_RATINGS.map((grade, index) => {
            const isActive = grade === normalized;
            const width = `${100 - index * 9}%`;
            return (
              <div key={grade} className="flex items-center gap-2">
                <span className="w-4 text-xs font-semibold text-slate-600">{grade}</span>
                <div className="h-3 flex-1 rounded-full bg-white/80">
                  <div
                    className={cn('h-3 rounded-full', ratingMeta[grade].bar, !isActive && 'opacity-35')}
                    style={{ width }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
