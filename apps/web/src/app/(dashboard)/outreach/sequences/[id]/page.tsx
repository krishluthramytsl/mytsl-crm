'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  useSequence, useSequenceEnrollments, useUnenrollLead,
  useUpdateSequence, useDeleteSequence, useEnrollLeads,
} from '@/hooks/useSequences';
import { useLeads } from '@/hooks/useLeads';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn, formatDate, formatRelativeTime } from '@/lib/utils';
import {
  ArrowLeft, Mail, Clock, Users, GitBranch, Trash2,
  Play, Pause, CheckCircle, X, Plus, ChevronRight,
} from 'lucide-react';

const ENROLLMENT_STATUS: Record<string, string> = {
  active:    'text-blue-700 border-blue-200 bg-blue-50',
  completed: 'text-green-700 border-green-200 bg-green-50',
  stopped:   'text-gray-600 border-gray-200 bg-gray-50',
  paused:    'text-yellow-700 border-yellow-200 bg-yellow-50',
};

export default function SequenceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const { data: sequence, isLoading } = useSequence(id);
  const { data: enrollments = [] } = useSequenceEnrollments(id);
  const updateSeq   = useUpdateSequence();
  const deleteSeq   = useDeleteSequence();
  const unenroll    = useUnenrollLead();
  const enrollLeads = useEnrollLeads();
  const { data: leadsData } = useLeads({ limit: 200 });

  const [showEnroll, setShowEnroll]     = useState(false);
  const [selected, setSelected]         = useState<string[]>([]);
  const [enrollResult, setEnrollResult] = useState<{ enrolled: number; skipped: number } | null>(null);

  const enrolledIds = new Set((enrollments as any[]).map((e) => e.leadId));
  const availableLeads = (leadsData?.data ?? []).filter((l: any) => l.email && !enrolledIds.has(l.id));

  async function handleDelete() {
    if (!confirm('Delete this sequence? This cannot be undone.')) return;
    await deleteSeq.mutateAsync(id);
    router.push('/outreach');
  }

  async function handleEnroll(e: React.FormEvent) {
    e.preventDefault();
    const res = await enrollLeads.mutateAsync({ sequenceId: id, leadIds: selected });
    setEnrollResult(res);
    setSelected([]);
    qc.invalidateQueries({ queryKey: ['sequence-enrollments', id] });
    qc.invalidateQueries({ queryKey: ['sequence', id] });
  }

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading…</div>;
  if (!sequence) return (
    <div className="p-8 text-center space-y-3">
      <p className="text-muted-foreground">Sequence not found</p>
      <Button variant="outline" onClick={() => router.push('/outreach')}>Back to outreach</Button>
    </div>
  );

  const emailSteps = sequence.steps.filter((s) => s.type === 'email');
  const totalDays  = sequence.steps.filter((s) => s.type === 'wait').reduce((n, s) => n + (s.days ?? 0), 0);
  const activeCount    = (enrollments as any[]).filter((e) => e.status === 'active').length;
  const completedCount = (enrollments as any[]).filter((e) => e.status === 'completed').length;
  const stoppedCount   = (enrollments as any[]).filter((e) => e.status === 'stopped').length;

  return (
    <div className="space-y-5">
      {/* Nav */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => router.push('/outreach')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to outreach
        </Button>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => updateSeq.mutate({ id, isActive: !sequence.isActive })}
            disabled={updateSeq.isPending}
          >
            {sequence.isActive
              ? <><Pause className="h-3.5 w-3.5 mr-1.5" />Pause</>
              : <><Play className="h-3.5 w-3.5 mr-1.5" />Resume</>}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="text-destructive border-destructive/30 hover:bg-destructive/5"
            onClick={handleDelete}
          >
            <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete
          </Button>
        </div>
      </div>

      {/* Header */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-5">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
            <GitBranch className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-bold text-foreground">{sequence.name}</h1>
              <Badge
                variant="outline"
                className={cn('text-xs', sequence.isActive
                  ? 'text-green-700 border-green-200 bg-green-50'
                  : 'text-gray-600 border-gray-200 bg-gray-50')}
              >
                {sequence.isActive ? 'Active' : 'Paused'}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {emailSteps.length} email{emailSteps.length !== 1 ? 's' : ''} · {totalDays} day span · Created {formatDate(sequence.createdAt)}
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-border">
          {[
            { label: 'Total enrolled',  value: (enrollments as any[]).length, color: 'text-primary' },
            { label: 'Active',          value: activeCount,                   color: 'text-blue-600' },
            { label: 'Completed',       value: completedCount,                color: 'text-green-600' },
            { label: 'Stopped',         value: stoppedCount,                  color: 'text-gray-500' },
          ].map((s) => (
            <div key={s.label} className="text-center p-3 rounded-lg bg-muted/30">
              <p className={cn('text-xl font-bold', s.color)}>{s.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Steps timeline */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <p className="text-sm font-semibold text-foreground">
            Sequence Steps ({sequence.steps.length})
          </p>
        </div>
        <div className="p-5">
          {sequence.steps.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No steps configured</p>
          ) : (
            <div className="space-y-0">
              {sequence.steps.map((step, i) => (
                <div key={step.id} className="flex gap-4">
                  {/* Timeline indicator */}
                  <div className="flex flex-col items-center flex-shrink-0 w-8">
                    <div className={cn(
                      'h-8 w-8 rounded-full flex items-center justify-center border-2',
                      step.type === 'email'
                        ? 'bg-blue-50 border-blue-300 text-blue-700'
                        : 'bg-orange-50 border-orange-300 text-orange-700'
                    )}>
                      {step.type === 'email'
                        ? <Mail className="h-3.5 w-3.5" />
                        : <Clock className="h-3.5 w-3.5" />}
                    </div>
                    {i < sequence.steps.length - 1 && (
                      <div className="w-0.5 bg-border flex-1 my-1 min-h-[16px]" />
                    )}
                  </div>

                  {/* Step content */}
                  <div className={cn('flex-1 min-w-0', i < sequence.steps.length - 1 ? 'pb-4' : 'pb-0')}>
                    <div className="rounded-lg border border-border bg-muted/20 p-3.5 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className={cn(
                            'text-xs capitalize',
                            step.type === 'email' ? 'text-blue-700 border-blue-200' : 'text-orange-700 border-orange-200'
                          )}
                        >
                          {step.type === 'email' ? 'Email' : 'Wait'} — Step {i + 1}
                        </Badge>
                      </div>
                      {step.type === 'wait' && (
                        <p className="text-sm text-foreground">
                          Wait <span className="font-semibold">{step.days} day{step.days !== 1 ? 's' : ''}</span> before next step
                        </p>
                      )}
                      {step.type === 'email' && (
                        <div className="space-y-1">
                          {step.subject && (
                            <p className="text-sm font-medium text-foreground">
                              Subject: {step.subject}
                            </p>
                          )}
                          {step.body && (
                            <p className="text-xs text-muted-foreground line-clamp-2">
                              {step.body}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Enrollments */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <p className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            Enrolled Leads ({(enrollments as any[]).length})
          </p>
          <Button size="sm" onClick={() => setShowEnroll((v) => !v)}>
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            {showEnroll ? 'Close' : 'Enroll leads'}
          </Button>
        </div>

        {/* Enroll panel */}
        {showEnroll && (
          <form onSubmit={handleEnroll} className="border-b border-border bg-muted/20 p-4 space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Select leads to enroll
            </p>
            <div className="rounded-lg border border-border divide-y divide-border max-h-52 overflow-y-auto bg-card">
              {availableLeads.length === 0 ? (
                <p className="px-3 py-4 text-sm text-muted-foreground text-center">
                  All leads with emails are already enrolled
                </p>
              ) : (
                availableLeads.map((lead: any) => (
                  <label key={lead.id} className="flex items-center gap-3 px-3 py-2.5 hover:bg-muted/30 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selected.includes(lead.id)}
                      onChange={() => setSelected((p) =>
                        p.includes(lead.id) ? p.filter((x) => x !== lead.id) : [...p, lead.id]
                      )}
                      className="rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground">
                        {lead.firstName} {lead.lastName}{lead.company ? ` · ${lead.company}` : ''}
                      </p>
                      <p className="text-xs text-muted-foreground">{lead.email}</p>
                    </div>
                  </label>
                ))
              )}
            </div>
            {enrollResult && (
              <p className="text-sm text-green-600 flex items-center gap-1.5">
                <CheckCircle className="h-4 w-4" />
                {enrollResult.enrolled} enrolled
                {enrollResult.skipped > 0 && `, ${enrollResult.skipped} skipped`}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => { setShowEnroll(false); setEnrollResult(null); }}>
                Close
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={!selected.length || enrollLeads.isPending}
              >
                {enrollLeads.isPending
                  ? 'Enrolling…'
                  : `Enroll ${selected.length} lead${selected.length !== 1 ? 's' : ''}`}
              </Button>
            </div>
          </form>
        )}

        {(enrollments as any[]).length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-10">No leads enrolled yet</p>
        ) : (
          <div className="divide-y divide-border">
            {(enrollments as any[]).map((e) => (
              <div key={e.id} className="flex items-center gap-4 px-5 py-3.5">
                <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-xs font-semibold text-muted-foreground flex-shrink-0">
                  {e.lead?.firstName?.charAt(0)}{e.lead?.lastName?.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {e.lead?.firstName} {e.lead?.lastName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {e.lead?.email}
                    {e.lead?.company && ` · ${e.lead.company}`}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs text-muted-foreground">
                    Step {(e.currentStep ?? 0) + 1} / {sequence.steps.length}
                  </span>
                  <Badge
                    variant="outline"
                    className={cn('text-xs capitalize', ENROLLMENT_STATUS[e.status] ?? '')}
                  >
                    {e.status}
                  </Badge>
                  {e.status === 'active' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-muted-foreground hover:text-destructive"
                      onClick={() => unenroll.mutate({ sequenceId: id, leadId: e.leadId })}
                      disabled={unenroll.isPending}
                    >
                      <X className="h-3 w-3 mr-1" /> Stop
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0 text-muted-foreground"
                    onClick={() => router.push(`/leads/${e.leadId}`)}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
