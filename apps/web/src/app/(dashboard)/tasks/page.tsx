'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  AlertTriangle, BarChart3, Bold, Calendar, CheckCircle2, ChevronLeft,
  ChevronRight, Circle, Clock, Columns3, Flag, Italic, List, ListOrdered,
  Loader2, MoreHorizontal, Pencil, Plus, Strikethrough, Target, Trash2,
  TrendingUp, Underline, User2, Users,
} from 'lucide-react';
import Link from 'next/link';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import UnderlineExt from '@tiptap/extension-underline';
import Placeholder from '@tiptap/extension-placeholder';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
// Textarea replaced by RichEditor
import {
  useCompleteTask, useCreateTask, useDeleteTask, useTaskStats, useTasks,
  useUpdateTask, type TaskFilter,
} from '@/hooks/useTasks';
import { useLeads } from '@/hooks/useLeads';
import { useProfile, useTeamMembers } from '@/hooks/useSettings';
import { cn, formatDate } from '@/lib/utils';

// ─── Rich text editor ─────────────────────────────────────────────────────────
function ToolbarBtn({ active, onClick, title, children }: { active?: boolean; onClick: () => void; title: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={e => { e.preventDefault(); onClick(); }}
      className={cn(
        'h-7 w-7 flex items-center justify-center rounded text-sm transition-colors',
        active
          ? 'bg-primary text-primary-foreground'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

function RichEditor({ value, onChange, placeholder }: { value: string; onChange: (html: string) => void; placeholder?: string }) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      UnderlineExt,
      Placeholder.configure({ placeholder: placeholder ?? 'Add details, notes, or links...' }),
    ],
    content: value || '',
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        class: 'min-h-[100px] max-h-[240px] overflow-y-auto px-3 py-2 text-sm text-foreground focus:outline-none prose prose-sm max-w-none',
      },
    },
  });

  // Sync external value changes (e.g. when dialog opens with editTask)
  useEffect(() => {
    if (!editor) return;
    const current = editor.getHTML();
    if (current !== value) {
      editor.commands.setContent(value || '');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  if (!editor) return null;

  return (
    <div className="rounded-lg border border-border focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-0 overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center gap-0.5 border-b border-border bg-muted/40 px-2 py-1">
        <ToolbarBtn active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold (Ctrl+B)">
          <Bold className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic (Ctrl+I)">
          <Italic className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Underline (Ctrl+U)">
          <Underline className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()} title="Strikethrough">
          <Strikethrough className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <div className="mx-1 h-4 w-px bg-border" />
        <ToolbarBtn active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullet list">
          <List className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Numbered list">
          <ListOrdered className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <div className="mx-1 h-4 w-px bg-border" />
        <ToolbarBtn active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="Heading">
          <span className="text-xs font-bold">H</span>
        </ToolbarBtn>
        <ToolbarBtn active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()} title="Blockquote">
          <span className="text-xs font-bold">"</span>
        </ToolbarBtn>
        <ToolbarBtn active={editor.isActive('code')} onClick={() => editor.chain().focus().toggleCode().run()} title="Inline code">
          <span className="font-mono text-xs">{`</>`}</span>
        </ToolbarBtn>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}

// ─── Config ───────────────────────────────────────────────────────────────────

const PRIORITY_CFG = {
  high:   { label: 'High',   cls: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-900/40',       dot: 'bg-red-500' },
  medium: { label: 'Medium', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/40', dot: 'bg-amber-500' },
  low:    { label: 'Low',    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900/40', dot: 'bg-emerald-500' },
} as const;

const FILTERS: { value: TaskFilter; label: string }[] = [
  { value: 'all',       label: 'All' },
  { value: 'today',     label: "Today" },
  { value: 'overdue',   label: 'Overdue' },
  { value: 'upcoming',  label: 'Upcoming' },
  { value: 'completed', label: 'Completed' },
];

const BOARD_COLS = [
  { id: 'overdue' as const, label: 'Overdue',   hdr: 'text-red-600',    cnt: 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400' },
  { id: 'today'   as const, label: 'Due Today',  hdr: 'text-orange-600', cnt: 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400' },
  { id: 'todo'    as const, label: 'To Do',      hdr: 'text-foreground', cnt: 'bg-muted text-muted-foreground' },
  { id: 'done'    as const, label: 'Done',       hdr: 'text-emerald-600',cnt: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' },
];

const MEMBER_COLORS = [
  'bg-violet-500', 'bg-blue-500', 'bg-emerald-500', 'bg-orange-500',
  'bg-pink-500', 'bg-cyan-500', 'bg-rose-500', 'bg-indigo-500',
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function initials(name: string) {
  return name.split(' ').map(w => w[0] ?? '').join('').toUpperCase().slice(0, 2);
}

type Bucket = 'overdue' | 'today' | 'todo' | 'done';

function dueBucket(task: any): Bucket {
  if (task.isCompleted) return 'done';
  if (!task.dueDate) return 'todo';
  const due = new Date(task.dueDate);
  const now = new Date();
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const end   = new Date(now); end.setHours(23, 59, 59, 999);
  if (due < start) return 'overdue';
  if (due <= end)  return 'today';
  return 'todo';
}

function formatDueDateTime(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  const hasTime = iso.includes('T') && !iso.endsWith('T00:00') && !iso.endsWith('T00:00:00.000Z');
  if (hasTime) {
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d);
  }
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
}

function DueDateChip({ dueDate, isCompleted }: { dueDate?: string | null; isCompleted: boolean }) {
  if (!dueDate) return null;
  const due   = new Date(dueDate);
  const now   = new Date();
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const end   = new Date(now); end.setHours(23, 59, 59, 999);
  const label = formatDueDateTime(dueDate);

  if (isCompleted) return <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Calendar className="h-3 w-3" />{label}</span>;
  if (due < now)   return <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600"><AlertTriangle className="h-3 w-3" />Overdue · {label}</span>;
  if (due <= end)  return <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600"><Clock className="h-3 w-3" />Due today · {label}</span>;
  return <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Calendar className="h-3 w-3" />{label}</span>;
}

function PriorityBadge({ priority }: { priority: string }) {
  const cfg = PRIORITY_CFG[priority as keyof typeof PRIORITY_CFG] ?? PRIORITY_CFG.medium;
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide', cfg.cls)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', cfg.dot)} />
      {cfg.label}
    </span>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, icon: Icon, iconCls }: {
  label: string; value: number; sub: string; icon: React.ElementType; iconCls: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white', iconCls)}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <div className="text-2xl font-bold tabular-nums text-foreground">{value}</div>
        <div className="text-xs font-semibold text-foreground">{label}</div>
        <div className="text-[10px] text-muted-foreground">{sub}</div>
      </div>
    </div>
  );
}

// ─── Member Card ──────────────────────────────────────────────────────────────

function MemberCard({ member, colorCls, selected, onSelect }: {
  member: any; colorCls: string; selected: boolean; onSelect: () => void;
}) {
  const pct = member.completionRate as number;
  return (
    <button
      onClick={onSelect}
      className={cn(
        'w-52 flex-shrink-0 rounded-xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-md',
        selected
          ? 'border-primary bg-primary/5 ring-1 ring-primary/30 shadow-md'
          : 'border-border bg-card hover:border-border/80',
      )}
    >
      <div className="flex items-center gap-3">
        <div className={cn('h-10 w-10 shrink-0 rounded-full grid place-items-center text-white text-sm font-bold', colorCls)}>
          {initials(member.name)}
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-foreground">{member.name}</div>
          <div className="text-[10px] capitalize text-muted-foreground">{member.role.replace(/_/g, ' ')}</div>
        </div>
      </div>

      <div className="mt-3 space-y-1">
        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
          <span>Week completion</span>
          <span className="font-bold text-foreground">{pct}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className={cn('h-full rounded-full transition-all duration-500',
              pct >= 70 ? 'bg-emerald-500' : pct >= 40 ? 'bg-amber-500' : 'bg-red-500')}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {member.today > 0 && (
          <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-700 dark:bg-orange-950/40 dark:text-orange-400">
            {member.today} today
          </span>
        )}
        {member.overdue > 0 && (
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-400">
            {member.overdue} late
          </span>
        )}
        {member.highPriority > 0 && (
          <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:bg-violet-950/40 dark:text-violet-400">
            {member.highPriority} urgent
          </span>
        )}
        {member.today === 0 && member.overdue === 0 && member.highPriority === 0 && (
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
            All clear
          </span>
        )}
      </div>

      <div className="mt-2 text-[10px] text-muted-foreground">
        {member.pending} pending · {member.completedThisWeek} done this week
      </div>
    </button>
  );
}

// ─── Task Card ────────────────────────────────────────────────────────────────

function TaskCard({ task, compact = false, onEdit }: { task: any; compact?: boolean; onEdit: (t: any) => void }) {
  const complete = useCompleteTask();
  const del      = useDeleteTask();
  const bucket   = dueBucket(task);

  return (
    <div className={cn(
      'group relative flex items-start gap-3 rounded-xl border bg-card p-4 transition-all hover:shadow-sm',
      task.isCompleted && 'opacity-60',
      !task.isCompleted && bucket === 'overdue' && 'border-red-200 dark:border-red-900/50',
      !task.isCompleted && bucket === 'today'   && 'border-orange-200 dark:border-orange-900/50',
      !task.isCompleted && bucket === 'todo'    && 'border-border',
      task.isCompleted                          && 'border-border',
    )}>
      <button
        onClick={() => !task.isCompleted && complete.mutate(task.id)}
        disabled={task.isCompleted || complete.isPending}
        className="mt-0.5 shrink-0 text-muted-foreground transition-colors hover:text-emerald-500 disabled:cursor-default"
      >
        {task.isCompleted
          ? <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          : <Circle className="h-5 w-5" />}
      </button>

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-start gap-2">
          <PriorityBadge priority={task.priority} />
          <Link
            href={`/tasks/${task.id}`}
            className={cn('text-sm font-semibold text-foreground hover:text-primary transition-colors',
              task.isCompleted && 'line-through text-muted-foreground')}
          >
            {task.title}
          </Link>
        </div>

        {!compact && task.description && (
          <div
            className="line-clamp-2 text-xs text-muted-foreground tiptap-preview [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_strong]:font-semibold [&_em]:italic"
            dangerouslySetInnerHTML={{ __html: task.description }}
          />
        )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <DueDateChip dueDate={task.dueDate} isCompleted={task.isCompleted} />
          {task.user && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <User2 className="h-3 w-3" />{task.user.name}
            </span>
          )}
          {task.lead && (
            <Link
              href={`/leads/${task.lead.id}`}
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
            >
              <Flag className="h-3 w-3" />
              {task.lead.firstName} {task.lead.lastName}
              {task.lead.company ? ` · ${task.lead.company}` : ''}
            </Link>
          )}
        </div>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger className="mt-0.5 h-7 w-7 shrink-0 inline-flex items-center justify-center rounded-lg text-muted-foreground opacity-0 transition-opacity hover:bg-accent group-hover:opacity-100">
          <MoreHorizontal className="h-4 w-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {!task.isCompleted && (
            <DropdownMenuItem onClick={() => onEdit(task)}>
              <Pencil className="mr-2 h-3.5 w-3.5" /> Edit task
            </DropdownMenuItem>
          )}
          {!task.isCompleted && (
            <DropdownMenuItem onClick={() => complete.mutate(task.id)}>
              <CheckCircle2 className="mr-2 h-3.5 w-3.5 text-emerald-500" /> Mark done
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            className="text-destructive"
            onClick={() => { if (confirm('Delete this task?')) del.mutate(task.id); }}
          >
            <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

// ─── Board View ───────────────────────────────────────────────────────────────

function BoardView({ tasks, onEdit }: { tasks: any[]; onEdit: (t: any) => void }) {
  const bucketed: Record<Bucket, any[]> = { overdue: [], today: [], todo: [], done: [] };
  for (const t of tasks) bucketed[dueBucket(t)].push(t);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {BOARD_COLS.map(col => (
        <div key={col.id} className="space-y-2">
          <div className="flex items-center gap-2 px-0.5">
            <h3 className={cn('text-sm font-bold', col.hdr)}>{col.label}</h3>
            <span className={cn('rounded-full px-2 py-0.5 text-xs font-bold', col.cnt)}>
              {bucketed[col.id].length}
            </span>
          </div>
          <div className="min-h-[80px] space-y-2">
            {bucketed[col.id].length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                No tasks
              </div>
            ) : (
              bucketed[col.id].map(t => (
                <TaskCard key={t.id} task={t} compact onEdit={onEdit} />
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Task Dialog (create + edit) ──────────────────────────────────────────────

const EMPTY_FORM = { title: '', description: '', dueDate: '', priority: 'medium', assignedTo: '', leadId: '' };

function TaskDialog({
  open, onClose, editTask, members, leads, isAdmin, myId,
}: {
  open: boolean;
  onClose: () => void;
  editTask: any | null;
  members: any[];
  leads: any[];
  isAdmin: boolean;
  myId: string;
}) {
  const isEdit = Boolean(editTask?.id);
  const create = useCreateTask();
  const update = useUpdateTask();
  const [form, setForm] = useState(EMPTY_FORM);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (editTask) {
      setForm({
        title:       editTask.title ?? '',
        description: editTask.description ?? '',
        dueDate:     editTask.dueDate ? editTask.dueDate.slice(0, 16) : '',
        priority:    editTask.priority ?? 'medium',
        assignedTo:  editTask.user?.id ?? '',
        leadId:      editTask.lead?.id ?? '',
      });
    } else {
      setForm({ ...EMPTY_FORM, assignedTo: isAdmin ? '' : myId });
    }
    setErr('');
  }, [editTask, open, isAdmin, myId]);

  function set(k: keyof typeof EMPTY_FORM, v: string) {
    setForm(p => ({ ...p, [k]: v }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    if (!form.title.trim()) { setErr('Title is required'); return; }
    try {
      const payload = {
        title:       form.title.trim(),
        description: form.description.trim() || undefined,
        dueDate:     form.dueDate || undefined,
        priority:    form.priority,
        assignedTo:  form.assignedTo || undefined,
        leadId:      form.leadId || undefined,
      };
      if (isEdit) {
        await update.mutateAsync({ id: editTask.id, ...payload });
      } else {
        await create.mutateAsync(payload);
      }
      onClose();
    } catch (e: any) {
      setErr(e?.response?.data?.error ?? e?.message ?? 'Something went wrong');
    }
  }

  const busy = create.isPending || update.isPending;

  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Task' : 'New Task'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {/* Title */}
          <div className="space-y-1.5">
            <Label>Title *</Label>
            <Input
              value={form.title}
              onChange={e => set('title', e.target.value)}
              placeholder="What needs to be done?"
              autoFocus
              required
            />
          </div>

          {/* Priority — visual picker */}
          <div className="space-y-1.5">
            <Label>Priority</Label>
            <div className="grid grid-cols-3 gap-2">
              {(['high', 'medium', 'low'] as const).map(p => {
                const cfg = PRIORITY_CFG[p];
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => set('priority', p)}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-all',
                      form.priority === p
                        ? cn(cfg.cls, 'ring-2 ring-offset-1', p === 'high' ? 'ring-red-400' : p === 'medium' ? 'ring-amber-400' : 'ring-emerald-400')
                        : 'border-border bg-background text-muted-foreground hover:border-border/80',
                    )}
                  >
                    <span className={cn('h-2 w-2 rounded-full', cfg.dot)} />
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Due date + time */}
            <div className="space-y-1.5">
              <Label>Due date &amp; time</Label>
              <Input
                type="datetime-local"
                value={form.dueDate}
                onChange={e => set('dueDate', e.target.value)}
              />
            </div>

            {/* Assign to */}
            {isAdmin && (
              <div className="space-y-1.5">
                <Label>Assign to</Label>
                <Select value={form.assignedTo} onValueChange={v => set('assignedTo', v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select member">
                      {form.assignedTo
                        ? (members.find(m => m.id === form.assignedTo)?.name ?? 'Unknown')
                        : 'Select member'}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {members.map(m => (
                      <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {/* Description — rich text */}
          <div className="space-y-1.5">
            <Label>Description <span className="text-muted-foreground">(optional)</span></Label>
            <RichEditor
              value={form.description}
              onChange={v => set('description', v)}
              placeholder="Add details, notes, or links..."
            />
          </div>

          {/* Lead link */}
          {leads.length > 0 && (
            <div className="space-y-1.5">
              <Label>Link to lead <span className="text-muted-foreground">(optional)</span></Label>
              <Select value={form.leadId} onValueChange={v => set('leadId', v)}>
                <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None</SelectItem>
                  {leads.map((l: any) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.firstName} {l.lastName}{l.company ? ` · ${l.company}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {err && (
            <p className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">{err}</p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy || !form.title.trim()}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Save changes' : 'Create task'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function TasksPage() {
  const [filter,          setFilter]          = useState<TaskFilter>('all');
  const [priorityFilter,  setPriorityFilter]  = useState('all');
  const [selectedMember,  setSelectedMember]  = useState('all');
  const [view,            setView]            = useState<'list' | 'board'>('list');
  const [page,            setPage]            = useState(1);
  const [showTeam,        setShowTeam]        = useState(true);
  const [dialogOpen,      setDialogOpen]      = useState(false);
  const [editTask,        setEditTask]        = useState<any>(null);

  const { data: profile }      = useProfile();
  const { data: statsData }    = useTaskStats();
  const { data: teamData }     = useTeamMembers();
  const { data: leadsData }    = useLeads({ limit: 200 });

  const isAdmin  = profile?.role !== 'sales_rep';
  const myId     = profile?.id ?? '';
  const members  = teamData ?? [];
  const leads    = leadsData?.data ?? [];

  const taskFilters = {
    filter,
    priority:       priorityFilter !== 'all' ? priorityFilter : undefined,
    assignedUserId: selectedMember !== 'all' ? selectedMember : undefined,
    page:           view === 'board' ? 1 : page,
    limit:          view === 'board' ? 200 : 25,
  };

  const { data: tasksData, isLoading } = useTasks(taskFilters);
  const tasks      = tasksData?.data ?? [];
  const totalPages = tasksData?.totalPages ?? 1;

  function handleFilterChange(f: TaskFilter) { setFilter(f); setPage(1); }
  function handleMemberSelect(id: string)    { setSelectedMember(id === selectedMember ? 'all' : id); setPage(1); }
  function handleEdit(t: any)                { setEditTask(t); setDialogOpen(true); }
  function closeDialog()                     { setDialogOpen(false); setEditTask(null); }
  function openCreate()                      { setEditTask(null); setDialogOpen(true); }

  const stats = statsData;

  return (
    <div className="space-y-5">
      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Task Manager</h1>
          <p className="text-sm text-muted-foreground">
            {tasksData?.total != null
              ? `${tasksData.total} task${tasksData.total !== 1 ? 's' : ''}${selectedMember !== 'all' ? ' for selected member' : ''}`
              : 'Daily tasks, priorities, and team progress'}
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" /> New Task
        </Button>
      </div>

      {/* ── Stats row ── */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active Tasks"       value={stats?.totalPending ?? 0}      sub="not yet completed"     icon={Target}      iconCls="bg-blue-500" />
        <StatCard label="Due Today"          value={stats?.dueToday ?? 0}          sub="need attention now"    icon={Clock}       iconCls="bg-orange-500" />
        <StatCard label="Overdue"            value={stats?.overdue ?? 0}           sub="past their due date"   icon={AlertTriangle} iconCls="bg-red-500" />
        <StatCard label="Done This Week"     value={stats?.completedThisWeek ?? 0} sub="completed in 7 days"   icon={TrendingUp}  iconCls="bg-emerald-500" />
      </div>

      {/* ── Team member cards (admin only) ── */}
      {isAdmin && members.length > 0 && (
        <div className="rounded-xl border border-border bg-card shadow-sm">
          <button
            onClick={() => setShowTeam(p => !p)}
            className="flex w-full items-center justify-between px-5 py-3 text-left"
          >
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">Team Overview</span>
              {selectedMember !== 'all' && (
                <Badge variant="outline" className="ml-1 text-xs">
                  Filtered
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              {selectedMember !== 'all' && (
                <button
                  className="rounded-md px-2 py-0.5 text-xs font-medium text-primary hover:underline"
                  onClick={e => { e.stopPropagation(); setSelectedMember('all'); }}
                >
                  Clear
                </button>
              )}
              <ChevronRight className={cn('h-4 w-4 text-muted-foreground transition-transform', showTeam && 'rotate-90')} />
            </div>
          </button>

          {showTeam && (
            <div className="border-t border-border px-5 pb-5 pt-4">
              <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-none [scrollbar-width:none]">
                {/* "All" card */}
                <button
                  onClick={() => setSelectedMember('all')}
                  className={cn(
                    'w-36 flex-shrink-0 rounded-xl border p-4 text-left transition-all hover:-translate-y-0.5',
                    selectedMember === 'all'
                      ? 'border-primary bg-primary/5 shadow-md ring-1 ring-primary/30'
                      : 'border-border bg-muted/40',
                  )}
                >
                  <div className="grid h-10 w-10 place-items-center rounded-full bg-muted">
                    <BarChart3 className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div className="mt-3 text-sm font-semibold text-foreground">All Members</div>
                  <div className="mt-1 text-[10px] text-muted-foreground">{stats?.totalPending ?? 0} active tasks</div>
                </button>

                {(stats?.memberStats ?? []).map((member, i) => (
                  <MemberCard
                    key={member.id}
                    member={member}
                    colorCls={MEMBER_COLORS[i % MEMBER_COLORS.length]!}
                    selected={selectedMember === member.id}
                    onSelect={() => handleMemberSelect(member.id)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Controls ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Filter tabs */}
        <div className="flex gap-0 border-b border-border">
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => handleFilterChange(value)}
              className={cn(
                'px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors',
                filter === value
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {/* Priority filter */}
          <Select value={priorityFilter} onValueChange={v => { setPriorityFilter(v); setPage(1); }}>
            <SelectTrigger className="h-9 w-36 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All priorities</SelectItem>
              <SelectItem value="high">🔴 High</SelectItem>
              <SelectItem value="medium">🟡 Medium</SelectItem>
              <SelectItem value="low">🟢 Low</SelectItem>
            </SelectContent>
          </Select>

          {/* View toggle */}
          <div className="flex overflow-hidden rounded-lg border border-border">
            <button
              onClick={() => setView('list')}
              className={cn('flex items-center gap-1.5 px-3 py-1.5 text-sm transition-colors',
                view === 'list' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted/50')}
            >
              <List className="h-4 w-4" /> List
            </button>
            <button
              onClick={() => setView('board')}
              className={cn('flex items-center gap-1.5 border-l border-border px-3 py-1.5 text-sm transition-colors',
                view === 'board' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted/50')}
            >
              <Columns3 className="h-4 w-4" /> Board
            </button>
          </div>
        </div>
      </div>

      {/* ── Task content ── */}
      {isLoading ? (
        <div className="flex items-center justify-center rounded-xl border border-border bg-card p-16">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : tasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-16 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm font-medium text-muted-foreground">No tasks found</p>
          <p className="mt-1 text-xs text-muted-foreground/70">
            {filter === 'all' ? 'Create a task to get started' : `No ${filter} tasks`}
          </p>
          {filter === 'all' && (
            <Button variant="outline" size="sm" className="mt-4" onClick={openCreate}>
              <Plus className="mr-1.5 h-4 w-4" /> Create first task
            </Button>
          )}
        </div>
      ) : view === 'board' ? (
        <BoardView tasks={tasks} onEdit={handleEdit} />
      ) : (
        <>
          <div className="space-y-2">
            {tasks.map((task: any) => (
              <TaskCard key={task.id} task={task} onEdit={handleEdit} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Page {page} of {totalPages} · {tasksData?.total} tasks</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                  <ChevronLeft className="mr-1 h-4 w-4" /> Prev
                </Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                  Next <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── Task Dialog ── */}
      <TaskDialog
        open={dialogOpen}
        onClose={closeDialog}
        editTask={editTask}
        members={members}
        leads={leads}
        isAdmin={isAdmin}
        myId={myId}
      />
    </div>
  );
}
