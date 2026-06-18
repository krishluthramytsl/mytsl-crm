'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Plus, CheckCircle2, XCircle, Clock, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  useLeaves, useMyLeaves, useLeaveBalance,
  useCreateLeave, useApproveLeave, useRejectLeave, useDeleteLeave,
} from '@/hooks/useAttendance';

const LEAVE_TYPE_LABELS: Record<string, string> = {
  annual: 'Annual Leave',
  sick: 'Sick Leave',
  casual: 'Casual Leave',
  unpaid: 'Unpaid Leave',
  maternity: 'Maternity Leave',
  paternity: 'Paternity Leave',
  comp_off: 'Compensatory Off',
  emergency: 'Emergency Leave',
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-gray-100 text-gray-600',
};

export default function LeavesPage() {
  const { data: session } = useSession();
  const user = (session as any)?.user;
  const isAdmin = user?.role === 'admin' || user?.role === 'manager';

  const [showApply, setShowApply] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [applyForm, setApplyForm] = useState({
    type: 'annual', startDate: '', endDate: '', reason: '',
  });

  const { data: allLeaves } = useLeaves({ limit: 50 });
  const { data: myLeaves } = useMyLeaves({ limit: 50 });
  const { data: balance } = useLeaveBalance();
  const createLeave = useCreateLeave();
  const approveLeave = useApproveLeave();
  const rejectLeave = useRejectLeave();
  const deleteLeave = useDeleteLeave();

  const myRecords = myLeaves?.data ?? [];
  const allRecords = allLeaves?.data ?? [];
  const pendingCount = allRecords.filter((r: any) => r.status === 'pending').length;

  async function submitApply(e: React.FormEvent) {
    e.preventDefault();
    try {
      await createLeave.mutateAsync(applyForm);
      toast.success('Leave request submitted');
      setShowApply(false);
      setApplyForm({ type: 'annual', startDate: '', endDate: '', reason: '' });
    } catch { /* global MutationCache */ }
  }

  async function handleApprove(id: string) {
    try {
      await approveLeave.mutateAsync(id);
      toast.success('Leave approved');
    } catch { /* global MutationCache */ }
  }

  async function handleReject() {
    if (!showRejectDialog) return;
    try {
      await rejectLeave.mutateAsync({ id: showRejectDialog, reason: rejectionReason });
      toast.success('Leave rejected');
      setShowRejectDialog(null);
      setRejectionReason('');
    } catch { /* global MutationCache */ }
  }

  async function handleDelete(id: string) {
    try {
      await deleteLeave.mutateAsync(id);
      toast.success('Leave request deleted');
    } catch { /* global MutationCache */ }
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Leave Management</h1>
          <p className="text-muted-foreground text-sm">Apply for leave and track approvals</p>
        </div>
        <Button onClick={() => setShowApply(true)}>
          <Plus className="w-4 h-4 mr-2" /> Apply for Leave
        </Button>
      </div>

      {/* Leave Balance */}
      {balance && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">My Leave Balance — {balance.year}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {['annual', 'sick', 'casual', 'comp_off'].map(type => (
                <div key={type} className="text-center border rounded-lg p-3">
                  <p className="text-xs text-muted-foreground mb-1">{LEAVE_TYPE_LABELS[type]}</p>
                  <p className="text-2xl font-bold">
                    {(balance.allowance[type] ?? 0) - (balance.used[type] ?? 0)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    of {balance.allowance[type]} remaining
                  </p>
                  <p className="text-xs text-red-500 mt-0.5">{balance.used[type] ?? 0} used</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="my">
        <TabsList>
          <TabsTrigger value="my">My Requests</TabsTrigger>
          {isAdmin && (
            <TabsTrigger value="all">
              All Requests
              {pendingCount > 0 && (
                <span className="ml-1.5 bg-yellow-500 text-white text-xs rounded-full w-4 h-4 inline-flex items-center justify-center">
                  {pendingCount}
                </span>
              )}
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="my">
          <Card>
            <CardContent className="pt-4">
              {myRecords.length === 0 ? (
                <p className="text-muted-foreground text-sm py-8 text-center">No leave requests yet.</p>
              ) : (
                <div className="space-y-3">
                  {myRecords.map((rec: any) => (
                    <div key={rec.id} className="border rounded-lg p-4 flex items-start justify-between gap-4">
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium">{LEAVE_TYPE_LABELS[rec.type]}</span>
                          <Badge className={STATUS_COLORS[rec.status]}>{rec.status.charAt(0).toUpperCase() + rec.status.slice(1)}</Badge>
                          <span className="text-sm text-muted-foreground">{rec.days} day{rec.days !== 1 ? 's' : ''}</span>
                        </div>
                        <p className="text-sm text-muted-foreground flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {format(new Date(rec.startDate), 'MMM d')} — {format(new Date(rec.endDate), 'MMM d, yyyy')}
                        </p>
                        {rec.reason && <p className="text-sm text-muted-foreground">{rec.reason}</p>}
                        {rec.status === 'rejected' && rec.rejectionReason && (
                          <p className="text-sm text-red-500">Rejection: {rec.rejectionReason}</p>
                        )}
                        {rec.approvedBy && (
                          <p className="text-xs text-muted-foreground">
                            {rec.status === 'approved' ? 'Approved' : 'Reviewed'} by {rec.approvedBy.name}
                            {rec.approvedAt ? ` on ${format(new Date(rec.approvedAt), 'MMM d')}` : ''}
                          </p>
                        )}
                      </div>
                      {rec.status === 'pending' && (
                        <Button size="sm" variant="ghost" className="text-red-500 shrink-0" onClick={() => handleDelete(rec.id)}>
                          Cancel
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="all">
            <Card>
              <CardContent className="pt-4">
                {allRecords.length === 0 ? (
                  <p className="text-muted-foreground text-sm py-8 text-center">No leave requests.</p>
                ) : (
                  <div className="space-y-3">
                    {allRecords.map((rec: any) => (
                      <div key={rec.id} className="border rounded-lg p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-1 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium">{rec.user?.name}</span>
                              <span className="text-muted-foreground text-sm">·</span>
                              <span className="text-sm">{LEAVE_TYPE_LABELS[rec.type]}</span>
                              <Badge className={STATUS_COLORS[rec.status]}>{rec.status.charAt(0).toUpperCase() + rec.status.slice(1)}</Badge>
                              <span className="text-sm text-muted-foreground">{rec.days} day{rec.days !== 1 ? 's' : ''}</span>
                            </div>
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {format(new Date(rec.startDate), 'MMM d')} — {format(new Date(rec.endDate), 'MMM d, yyyy')}
                            </p>
                            {rec.reason && <p className="text-sm text-muted-foreground">{rec.reason}</p>}
                            {rec.status === 'rejected' && rec.rejectionReason && (
                              <p className="text-sm text-red-500">Rejection: {rec.rejectionReason}</p>
                            )}
                          </div>
                          {rec.status === 'pending' && (
                            <div className="flex gap-2 shrink-0">
                              <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => handleApprove(rec.id)}>
                                <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Approve
                              </Button>
                              <Button size="sm" variant="outline" className="text-red-500 border-red-200" onClick={() => setShowRejectDialog(rec.id)}>
                                <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Apply Dialog */}
      <Dialog open={showApply} onOpenChange={setShowApply}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Apply for Leave</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitApply} className="space-y-4">
            <div className="space-y-1">
              <Label>Leave Type</Label>
              <Select value={applyForm.type} onValueChange={v => setApplyForm(p => ({ ...p, type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(LEAVE_TYPE_LABELS).map(([v, l]) => (
                    <SelectItem key={v} value={v}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>From</Label>
                <Input type="date" value={applyForm.startDate} onChange={e => setApplyForm(p => ({ ...p, startDate: e.target.value }))} required />
              </div>
              <div className="space-y-1">
                <Label>To</Label>
                <Input
                  type="date"
                  value={applyForm.endDate}
                  min={applyForm.startDate}
                  onChange={e => setApplyForm(p => ({ ...p, endDate: e.target.value }))}
                  required
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Reason</Label>
              <Textarea
                value={applyForm.reason}
                onChange={e => setApplyForm(p => ({ ...p, reason: e.target.value }))}
                placeholder="Brief reason for leave..."
                rows={3}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowApply(false)}>Cancel</Button>
              <Button type="submit" disabled={createLeave.isPending}>Submit Request</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={!!showRejectDialog} onOpenChange={() => setShowRejectDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Reject Leave Request</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Reason for Rejection</Label>
              <Textarea
                value={rejectionReason}
                onChange={e => setRejectionReason(e.target.value)}
                placeholder="Please provide a reason..."
                rows={3}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowRejectDialog(null)}>Cancel</Button>
              <Button variant="destructive" onClick={handleReject} disabled={rejectLeave.isPending}>Reject</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
