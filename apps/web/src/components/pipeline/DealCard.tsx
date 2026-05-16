'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Trash2, GripVertical } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useDeleteDeal } from '@/hooks/useDeals';

interface DealCardProps {
  deal: any;
}

export function DealCard({ deal }: DealCardProps) {
  const deleteDeal = useDeleteDeal();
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
      className="bg-card border border-border rounded-lg p-3 space-y-2.5 cursor-default select-none shadow-sm hover:shadow-md transition-shadow"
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
            <DropdownMenuItem
              className="text-destructive"
              onClick={() => deleteDeal.mutate(deal.id)}
            >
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
          {formatCurrency(Number(deal.value), deal.currency ?? 'USD')}
        </span>
        {deal.probability > 0 && (
          <span className="text-xs text-muted-foreground">{deal.probability}%</span>
        )}
      </div>

      {/* Probability bar */}
      {deal.probability > 0 && (
        <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all"
            style={{ width: `${deal.probability}%` }}
          />
        </div>
      )}
    </div>
  );
}
