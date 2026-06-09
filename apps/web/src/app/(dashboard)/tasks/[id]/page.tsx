'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useTask, useCompleteTask, useUpdateTask, useDeleteTask } from '@/hooks/useTasks';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatDate, formatRelativeTime, cn } from '@/lib/utils';
import {
  ArrowLeft, CheckCircle2, Circle, CalendarClock, Building2,
  User, Pencil, Trash2, Clock, AlarmClock,
} from 'lucide-react';

const PRIORITY_CFG: Record<string, { label: string; className: string }> = {
  high:   { label: 'High',   className: 'text-red-700 border-red-200 bg-red-50' },
  medium: { label: 'Medium', className: 'text-yellow-700 border-yellow-200 bg-yellow-50' },
  low:    { label: 'Low',    className: 'text-green-700 border-green-200 bg-green-50' },
};

function dueBucket(dueDate: string | null, isCompleted: boolean): { label: string; className: string } | null {
  if (isCompleted) return null;
  if (!dueDate) return null;
  const due = new Date(dueDate);
  const now = new Date();
  const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);
  const todayEnd   = new Date(now); todayEnd.setHours(23, 59, 59, 999);
  const tomorrowEnd = new Date(todayEnd); tomorrowEnd.setDate(tomorrowEnd.getDate() + 1);
  if (due < todayStart)  return { label: 'Overdue',      className: 'text-red-700 border-red-200 bg-red-50' };
  if (due <= todayEnd)   return { label: 'Due today',    className: 'text-orange-700 border-orange-200 bg-orange-50' };
  if (due <= tomorrowEnd) return { label: 'Due tomorrow', className: 'text-yellow-700 border-yellow-200 bg-yellow-50' };
  return null;
}

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { data: task, isLoading } = useTask(id);
  const completeTask = useCompleteTask();
  const updateTask   = useUpdateTask();
  const deleteTask   = useDeleteTask();

  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', description: '', dueDate: '', priority: 'medium' });

  function openEdit() {
    if (!task) return;
    setEditForm({
      title:       task.title,
      description: task.description ?? '',
      dueDate:     task.dueDate ? task.dueDate.slice(0, 10) : '',
      priority:    task.priority,
    });
    setShowEdit(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await updateTask.mutateAsync({ id, ...editForm, dueDate: editForm.dueDate || undefined });
    qc.invalidateQueries({ queryKey: ['task', id] });
    setShowEdit(false);
  }

  async function handleDelete() {
    if (!confirm('Delete this task? This cannot be undone.')) return;
    await deleteTask.mutateAsync(id);
    router.push('/tasks');
  }

  async function handleComplete() {
    await completeTask.mutateAsync(id);
    qc.invalidateQueries({ queryKey: ['task', id] });
  }

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading…</div>;
  if (!task) return (
    <div className="p-8 text-center space-y-3">
      <p className="text-muted-foreground">Task not found</p>
      <Button variant="outline" onClick={() => router.push('/tasks')}>Back to tasks</Button>
    </div>
  );

  const priorityCfg = PRIORITY_CFG[task.priority] ?? PRIORITY_CFG['medium']!;
  const dueBadge    = dueBucket(task.dueDate, task.isCompleted);

  return (
    <div className="space-y-5 max-w-2xl">
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => router.push('/tasks')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to tasks
        </Button>
        <div className="flex items-center gap-2">
          {!task.isCompleted && (
            <Button variant="outline" size="sm" onClick={openEdit}>
              <Pencil className="h-3.5 w-3.5 mr-1.5" /> Edit
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="text-destructive border-destructive/30 hover:bg-destructive/5"
            onClick={handleDelete}
          >
            <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete
          </Button>
        </div>
      </div>

      {/* Task header card */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-start gap-4">
          <button
            onClick={handleComplete}
            disabled={task.isCompleted || completeTask.isPending}
            className="mt-1 flex-shrink-0 text-muted-foreground hover:text-primary transition-colors disabled:cursor-default"
          >
            {task.isCompleted
              ? <CheckCircle2 className="h-6 w-6 text-green-500" />
              : <Circle className="h-6 w-6" />}
          </button>
          <div className="flex-1 min-w-0">
            <h1 className={cn('text-xl font-bold text-foreground', task.isCompleted && 'line-through text-muted-foreground')}>
              {task.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <Badge variant="outline" className={cn('text-xs capitalize', priorityCfg.className)}>
                {priorityCfg.label} priority
              </Badge>
              {task.isCompleted && (
                <Badge variant="outline" className="text-xs text-green-700 border-green-200 bg-green-50">
                  Completed
                </Badge>
              )}
              {dueBadge && (
                <Badge variant="outline" className={cn('text-xs', dueBadge.className)}>
                  {dueBadge.label}
                </Badge>
              )}
            </div>
          </div>
        </div>

        {task.description && (
          <div className="pt-4 border-t border-border">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Description</p>
            <p className="text-sm text-muted-foreground whitespace-pre-line">{task.description}</p>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-border">
          {task.dueDate && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                <AlarmClock className="h-3 w-3" /> Due date
              </p>
              <p className="text-sm font-medium">{formatDate(task.dueDate)}</p>
            </div>
          )}
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
              <Clock className="h-3 w-3" /> Created
            </p>
            <p className="text-sm font-medium">{formatRelativeTime(task.createdAt)}</p>
          </div>
          {task.completedAt && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Completed</p>
              <p className="text-sm font-medium">{formatDate(task.completedAt)}</p>
            </div>
          )}
        </div>
      </div>

      {/* Complete CTA */}
      {!task.isCompleted && (
        <Button
          className="w-full"
          onClick={handleComplete}
          disabled={completeTask.isPending}
        >
          <CheckCircle2 className="h-4 w-4 mr-2" />
          {completeTask.isPending ? 'Marking complete…' : 'Mark as complete'}
        </Button>
      )}

      {/* Linked lead */}
      {task.lead && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border">
            <p className="text-sm font-semibold text-foreground flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" /> Linked Lead
            </p>
          </div>
          <div
            className="flex items-center gap-4 px-5 py-4 hover:bg-muted/30 cursor-pointer transition-colors"
            onClick={() => router.push(`/leads/${task.lead.id}`)}
          >
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary flex-shrink-0">
              {task.lead.firstName?.charAt(0)}{task.lead.lastName?.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">
                {task.lead.firstName} {task.lead.lastName}
              </p>
              {task.lead.company && (
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <Building2 className="h-3 w-3" /> {task.lead.company}
                </p>
              )}
              {task.lead.email && <p className="text-xs text-muted-foreground">{task.lead.email}</p>}
            </div>
            <span className="text-xs text-muted-foreground capitalize bg-muted px-2 py-0.5 rounded-full">
              {task.lead.status}
            </span>
          </div>
        </div>
      )}

      {/* Assigned user */}
      {task.user && (
        <div className="rounded-xl border border-border bg-card px-5 py-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Assigned to</p>
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-xs font-semibold text-muted-foreground">
              {task.user.name?.charAt(0)}
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">{task.user.name}</p>
              <p className="text-xs text-muted-foreground">{task.user.email}</p>
            </div>
          </div>
        </div>
      )}

      {/* Metrics row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Priority',  value: task.priority,   color: task.priority === 'high' ? 'text-red-600' : task.priority === 'medium' ? 'text-yellow-600' : 'text-green-600' },
          { label: 'Status',    value: task.isCompleted ? 'Completed' : 'Open', color: task.isCompleted ? 'text-green-600' : 'text-primary' },
          { label: 'Due',       value: task.dueDate ? formatDate(task.dueDate) : 'No due date', color: 'text-muted-foreground' },
        ].map(m => (
          <div key={m.label} className="rounded-xl border border-border bg-card p-4 text-center">
            <p className={cn('text-sm font-bold capitalize', m.color)}>{m.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{m.label}</p>
          </div>
        ))}
      </div>

      {/* Edit dialog */}
      <Dialog open={showEdit} onOpenChange={o => !o && setShowEdit(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Edit Task</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label>Title *</Label>
              <Input
                value={editForm.title}
                onChange={e => setEditForm(p => ({ ...p, title: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={editForm.description}
                onChange={e => setEditForm(p => ({ ...p, description: e.target.value }))}
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Due date</Label>
                <Input
                  type="date"
                  value={editForm.dueDate}
                  onChange={e => setEditForm(p => ({ ...p, dueDate: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select value={editForm.priority} onValueChange={v => setEditForm(p => ({ ...p, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <Button type="button" variant="outline" onClick={() => setShowEdit(false)}>Cancel</Button>
              <Button type="submit" disabled={updateTask.isPending || !editForm.title}>
                {updateTask.isPending ? 'Saving…' : 'Save changes'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
