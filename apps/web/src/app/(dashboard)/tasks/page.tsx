'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useTasks, useCreateTask, useCompleteTask, useUpdateTask, useDeleteTask, type TaskFilter } from '@/hooks/useTasks';
import { useLeads } from '@/hooks/useLeads';
import { cn, formatDate } from '@/lib/utils';
import Link from 'next/link';
import { Plus, CheckCircle2, Circle, CalendarClock, ChevronLeft, ChevronRight, List, Columns3, Pencil, Trash2, MoreHorizontal } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

const FILTERS: { value: TaskFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'today', label: 'Today' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'completed', label: 'Completed' },
];

const PRIORITY_BADGE: Record<string, string> = {
  high:   'text-red-700 border-red-200 bg-red-50',
  medium: 'text-yellow-700 border-yellow-200 bg-yellow-50',
  low:    'text-green-700 border-green-200 bg-green-50',
};

const EMPTY_MESSAGES: Record<TaskFilter, string> = {
  all:       'No tasks yet — add one to get started',
  today:     'No tasks due today',
  overdue:   'No overdue tasks',
  upcoming:  'No upcoming tasks this week',
  completed: 'No completed tasks yet',
};

function dueBucket(task: any): 'overdue' | 'today' | 'todo' | 'done' {
  if (task.isCompleted) return 'done';
  if (!task.dueDate) return 'todo';
  const due = new Date(task.dueDate);
  const now = new Date();
  const todayEnd = new Date(now); todayEnd.setHours(23, 59, 59, 999);
  const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);
  if (due < todayStart) return 'overdue';
  if (due <= todayEnd) return 'today';
  return 'todo';
}

function DueDateLabel({ dueDate, isCompleted }: { dueDate?: string | null; isCompleted: boolean }) {
  if (!dueDate) return null;
  const due = new Date(dueDate);
  const now = new Date();
  const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now); todayEnd.setHours(23, 59, 59, 999);
  const tomorrowEnd = new Date(todayEnd); tomorrowEnd.setDate(tomorrowEnd.getDate() + 1);
  if (isCompleted) return <span className="text-xs text-muted-foreground">Due {formatDate(dueDate)}</span>;
  if (due < todayStart) return <span className="text-xs font-medium text-red-600">Overdue · {formatDate(dueDate)}</span>;
  if (due <= todayEnd) return <span className="text-xs font-medium text-orange-600">Due today</span>;
  if (due <= tomorrowEnd) return <span className="text-xs font-medium text-yellow-600">Due tomorrow</span>;
  return <span className="text-xs text-muted-foreground">Due {formatDate(dueDate)}</span>;
}

// ─── Task card (shared between list and kanban) ───────────────────────────────

function TaskCard({ task, compact = false, onEdit }: { task: any; compact?: boolean; onEdit?: (t: any) => void }) {
  const router = useRouter();
  const completeTask = useCompleteTask();
  const deleteTask   = useDeleteTask();
  return (
    <div className={cn(
      'flex items-start gap-3 rounded-xl border border-border bg-card p-3.5 hover:bg-muted/30 transition-colors',
      task.isCompleted && 'opacity-60'
    )}>
      <button
        onClick={() => !task.isCompleted && completeTask.mutate(task.id)}
        disabled={task.isCompleted || completeTask.isPending}
        className="mt-0.5 flex-shrink-0 text-muted-foreground hover:text-primary transition-colors disabled:cursor-default"
      >
        {task.isCompleted ? <CheckCircle2 className="h-5 w-5 text-green-500" /> : <Circle className="h-5 w-5" />}
      </button>
      <div className="flex-1 min-w-0 space-y-1">
        <Link
          href={`/tasks/${task.id}`}
          className={cn('text-sm font-medium text-foreground hover:text-primary hover:underline', task.isCompleted && 'line-through text-muted-foreground')}
        >
          {task.title}
        </Link>
        {!compact && task.description && (
          <p className="text-xs text-muted-foreground truncate">{task.description}</p>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
          {task.lead && (
            <button onClick={() => router.push(`/leads/${task.lead.id}`)} className="text-xs text-primary hover:underline">
              {task.lead.firstName} {task.lead.lastName}{task.lead.company ? ` · ${task.lead.company}` : ''}
            </button>
          )}
          <DueDateLabel dueDate={task.dueDate} isCompleted={task.isCompleted} />
        </div>
      </div>
      <Badge variant="outline" className={cn('flex-shrink-0 text-xs capitalize mt-0.5', PRIORITY_BADGE[task.priority] ?? '')}>
        {task.priority}
      </Badge>
      <DropdownMenu>
        <DropdownMenuTrigger className="h-6 w-6 flex-shrink-0 inline-flex items-center justify-center rounded hover:bg-accent text-muted-foreground mt-0.5">
          <MoreHorizontal className="h-3.5 w-3.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {!task.isCompleted && onEdit && (
            <DropdownMenuItem onClick={() => onEdit(task)}>
              <Pencil className="h-3.5 w-3.5 mr-2" /> Edit
            </DropdownMenuItem>
          )}
          {!task.isCompleted && (
            <DropdownMenuItem onClick={() => completeTask.mutate(task.id)}>
              <CheckCircle2 className="h-3.5 w-3.5 mr-2 text-green-500" /> Mark complete
            </DropdownMenuItem>
          )}
          <DropdownMenuItem className="text-destructive" onClick={() => { if (confirm('Delete this task?')) deleteTask.mutate(task.id); }}>
            <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

// ─── Kanban column ────────────────────────────────────────────────────────────

const COLUMNS: { id: 'overdue' | 'today' | 'todo' | 'done'; label: string; color: string }[] = [
  { id: 'overdue', label: 'Overdue', color: 'text-red-600' },
  { id: 'today',   label: 'Due Today', color: 'text-orange-500' },
  { id: 'todo',    label: 'To Do', color: 'text-foreground' },
  { id: 'done',    label: 'Done', color: 'text-green-600' },
];

function KanbanView({ tasks, onEdit }: { tasks: any[]; onEdit: (t: any) => void }) {
  const bucketed: Record<string, any[]> = { overdue: [], today: [], todo: [], done: [] };
  for (const t of tasks) bucketed[dueBucket(t)].push(t);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {COLUMNS.map((col) => (
        <div key={col.id} className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h3 className={cn('text-sm font-semibold', col.color)}>{col.label}</h3>
            <span className="text-xs text-muted-foreground bg-muted rounded-full px-2 py-0.5">{bucketed[col.id].length}</span>
          </div>
          <div className="space-y-2 min-h-[80px]">
            {bucketed[col.id].length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">Empty</div>
            ) : (
              bucketed[col.id].map((t) => <TaskCard key={t.id} task={t} compact onEdit={onEdit} />)
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function TasksPage() {
  const router = useRouter();
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [page, setPage] = useState(1);
  const [view, setView] = useState<'list' | 'kanban'>('list');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ leadId: '', title: '', description: '', dueDate: '', priority: 'medium' });
  const [editTask, setEditTask] = useState<any>(null);
  const [editForm, setEditForm] = useState({ title: '', description: '', dueDate: '', priority: 'medium' });
  const updateTask = useUpdateTask();

  const { data, isLoading } = useTasks({ filter, page: view === 'kanban' ? 1 : page, limit: view === 'kanban' ? 200 : 25 });
  const { data: leadsData } = useLeads({ limit: 100 });
  const createTask = useCreateTask();

  const tasks = data?.data ?? [];
  const totalPages = data?.totalPages ?? 1;

  function handleEdit(t: any) {
    setEditTask(t);
    setEditForm({ title: t.title, description: t.description ?? '', dueDate: t.dueDate ? t.dueDate.slice(0, 10) : '', priority: t.priority });
  }

  function handleFilterChange(f: TaskFilter) { setFilter(f); setPage(1); }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await createTask.mutateAsync({
        leadId: form.leadId, title: form.title,
        description: form.description || undefined,
        dueDate: form.dueDate || undefined, priority: form.priority,
      });
      setShowCreate(false);
      setForm({ leadId: '', title: '', description: '', dueDate: '', priority: 'medium' });
    } catch {}
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tasks</h1>
          <p className="text-sm text-muted-foreground">
            {data?.total != null ? `${data.total} task${data.total !== 1 ? 's' : ''}` : 'Your task inbox and reminders'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex rounded-lg border border-border overflow-hidden">
            <button
              onClick={() => setView('list')}
              className={cn('flex items-center gap-1.5 px-3 py-1.5 text-sm transition-colors', view === 'list' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted/50')}
            >
              <List className="h-4 w-4" /> List
            </button>
            <button
              onClick={() => setView('kanban')}
              className={cn('flex items-center gap-1.5 px-3 py-1.5 text-sm transition-colors border-l border-border', view === 'kanban' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted/50')}
            >
              <Columns3 className="h-4 w-4" /> Board
            </button>
          </div>
          <Button id="tour-add-task" onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4 mr-2" /> Add Task
          </Button>
        </div>
      </div>

      {/* Filter tabs */}
      <div id="tour-task-filters" className="flex gap-1 border-b border-border">
        {FILTERS.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => handleFilterChange(value)}
            className={cn(
              'px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors',
              filter === value ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div id="tour-task-list" />
      {isLoading ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">Loading tasks...</div>
      ) : tasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center space-y-2">
          <CalendarClock className="h-8 w-8 text-muted-foreground mx-auto" />
          <p className="text-sm text-muted-foreground">{EMPTY_MESSAGES[filter]}</p>
          {filter === 'all' && (
            <Button variant="outline" size="sm" onClick={() => setShowCreate(true)}>
              <Plus className="h-4 w-4 mr-1" /> Add your first task
            </Button>
          )}
        </div>
      ) : view === 'kanban' ? (
        <KanbanView tasks={tasks} onEdit={handleEdit} />
      ) : (
        <>
          <div className="space-y-2">
            {tasks.map((task: any) => (
              <TaskCard key={task.id} task={task} onEdit={t => { setEditTask(t); setEditForm({ title: t.title, description: t.description ?? '', dueDate: t.dueDate ? t.dueDate.slice(0, 10) : '', priority: t.priority }); }} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                </Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                  Next <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Edit task dialog */}
      <Dialog open={!!editTask} onOpenChange={o => !o && setEditTask(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Edit Task</DialogTitle></DialogHeader>
          <form onSubmit={async e => { e.preventDefault(); await updateTask.mutateAsync({ id: editTask.id, ...editForm, dueDate: editForm.dueDate || undefined }); setEditTask(null); }} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label>Title *</Label>
              <Input value={editForm.title} onChange={e => setEditForm(p => ({ ...p, title: e.target.value }))} required />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea value={editForm.description} onChange={e => setEditForm(p => ({ ...p, description: e.target.value }))} rows={2} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Due date</Label>
                <Input type="date" value={editForm.dueDate} onChange={e => setEditForm(p => ({ ...p, dueDate: e.target.value }))} />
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
              <Button type="button" variant="outline" onClick={() => setEditTask(null)}>Cancel</Button>
              <Button type="submit" disabled={updateTask.isPending || !editForm.title}>
                {updateTask.isPending ? 'Saving…' : 'Save changes'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create task dialog */}
      <Dialog open={showCreate} onOpenChange={(o) => !o && setShowCreate(false)} modal={false}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Add Task</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label>Lead *</Label>
              <Select value={form.leadId} onValueChange={(v) => setForm((p) => ({ ...p, leadId: v }))}>
                <SelectTrigger><SelectValue placeholder="Select a lead" /></SelectTrigger>
                <SelectContent>
                  {(leadsData?.data ?? []).map((lead: any) => (
                    <SelectItem key={lead.id} value={lead.id}>
                      {lead.firstName} {lead.lastName}{lead.company ? ` · ${lead.company}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="task-title">Title *</Label>
              <Input id="task-title" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="e.g. Follow up call, Send proposal" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="task-desc">Description</Label>
              <Textarea id="task-desc" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} placeholder="Optional details..." rows={2} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="task-due">Due date</Label>
                <Input id="task-due" type="date" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={(v) => setForm((p) => ({ ...p, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button type="submit" disabled={createTask.isPending || !form.leadId || !form.title}>
                {createTask.isPending ? 'Creating...' : 'Create task'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
