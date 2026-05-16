import { Badge } from '@/components/ui/badge';
import { LeadStatus } from '@bd-crm/shared';
import { cn } from '@/lib/utils';

const statusConfig: Record<LeadStatus, { label: string; className: string }> = {
  [LeadStatus.NEW]:       { label: 'New',       className: 'bg-blue-100 text-blue-700 border-blue-200' },
  [LeadStatus.CONTACTED]: { label: 'Contacted', className: 'bg-purple-100 text-purple-700 border-purple-200' },
  [LeadStatus.QUALIFIED]: { label: 'Qualified', className: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  [LeadStatus.PROPOSAL]:  { label: 'Proposal',  className: 'bg-orange-100 text-orange-700 border-orange-200' },
  [LeadStatus.WON]:       { label: 'Won',       className: 'bg-green-100 text-green-700 border-green-200' },
  [LeadStatus.LOST]:      { label: 'Lost',      className: 'bg-red-100 text-red-700 border-red-200' },
};

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  const config = statusConfig[status] ?? { label: status, className: '' };
  return (
    <Badge variant="outline" className={cn('text-xs font-medium', config.className)}>
      {config.label}
    </Badge>
  );
}
