'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { LeadStatusBadge } from './LeadStatusBadge';
import { LeadScore } from './LeadScore';
import { LeadForm } from './LeadForm';
import { useDeleteLead } from '@/hooks/useLeads';
import api from '@/lib/api';
import { formatRelativeTime } from '@/lib/utils';
import { MoreHorizontal, Pencil, Trash2, ExternalLink } from 'lucide-react';
import type { Lead } from '@bd-crm/shared';

interface LeadTableProps {
  leads: Lead[];
  isLoading: boolean;
}

export function LeadTable({ leads, isLoading }: LeadTableProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const deleteLead = useDeleteLead();
  const [editLead, setEditLead] = useState<Lead | null>(null);

  const handleMouseEnter = useCallback((lead: Lead) => {
    router.prefetch(`/leads/${lead.id}`);
    queryClient.prefetchQuery({
      queryKey: ['leads', lead.id],
      queryFn: async () => { const { data } = await api.get(`/leads/${lead.id}`); return data; },
      staleTime: 30 * 1000,
    });
  }, [router, queryClient]);

  if (isLoading) {
    return (
      <div className="rounded-xl border border-border bg-card">
        <div className="p-8 text-center text-muted-foreground text-sm">Loading leads...</div>
      </div>
    );
  }

  if (leads.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card">
        <div className="p-12 text-center space-y-2">
          <p className="text-muted-foreground">No leads found</p>
          <p className="text-sm text-muted-foreground">Add your first lead or adjust filters</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Name</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Score</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Assigned to</TableHead>
              <TableHead>Added</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {leads.map((lead) => (
              <TableRow
                key={lead.id}
                className="cursor-pointer"
                onMouseEnter={() => handleMouseEnter(lead)}
                onClick={() => router.push(`/leads/${lead.id}`)}
              >
                <TableCell>
                  <div>
                    <p className="font-medium text-foreground">
                      {lead.firstName} {lead.lastName}
                    </p>
                    {lead.email && (
                      <p className="text-xs text-muted-foreground">{lead.email}</p>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <p className="text-sm">{lead.company ?? '—'}</p>
                  {lead.title && <p className="text-xs text-muted-foreground">{lead.title}</p>}
                </TableCell>
                <TableCell>
                  <LeadStatusBadge status={lead.status as any} />
                </TableCell>
                <TableCell>
                  <LeadScore score={lead.score} size="sm" />
                </TableCell>
                <TableCell>
                  <span className="text-sm text-muted-foreground capitalize">
                    {lead.source.replace('_', ' ')}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="text-sm text-muted-foreground">
                    {(lead as any).assignedUser?.name ?? '—'}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="text-sm text-muted-foreground">
                    {formatRelativeTime(lead.createdAt)}
                  </span>
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <DropdownMenu>
                    <DropdownMenuTrigger className="h-8 w-8 inline-flex items-center justify-center rounded-md hover:bg-accent transition-colors">
                      <MoreHorizontal className="h-4 w-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => router.push(`/leads/${lead.id}`)}>
                        <ExternalLink className="h-4 w-4 mr-2" /> View profile
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setEditLead(lead)}>
                        <Pencil className="h-4 w-4 mr-2" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={() => deleteLead.mutate(lead.id)}
                      >
                        <Trash2 className="h-4 w-4 mr-2" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <LeadForm open={!!editLead} lead={editLead} onClose={() => setEditLead(null)} />
    </>
  );
}
