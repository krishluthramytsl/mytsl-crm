import { cn } from '@/lib/utils';

interface LeadScoreProps {
  score: number;
  showLabel?: boolean;
  size?: 'sm' | 'md';
}

export function LeadScore({ score, showLabel = false, size = 'md' }: LeadScoreProps) {
  const color =
    score >= 70 ? 'bg-green-100 text-green-700 border-green-200' :
    score >= 40 ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
                  'bg-red-100 text-red-700 border-red-200';

  const label = score >= 70 ? 'Hot' : score >= 40 ? 'Warm' : 'Cold';

  return (
    <span className={cn(
      'inline-flex items-center gap-1 rounded-full border font-medium',
      size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-0.5 text-sm',
      color
    )}>
      {score}
      {showLabel && <span className="opacity-70">· {label}</span>}
    </span>
  );
}
