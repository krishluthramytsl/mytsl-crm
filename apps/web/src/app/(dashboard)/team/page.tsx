'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  useProfile,
  useTeamMembers, useInviteUser, useUpdateUserRole, useToggleUserActive, useDeleteUser,
} from '@/hooks/useSettings';
import { useTeamPerformance } from '@/hooks/useAnalytics';
import { useGoalsWithActuals, useUpsertGoal, type GoalType } from '@/hooks/useGoals';
import { cn, formatCurrency, formatRelativeTime } from '@/lib/utils';
import { Plus, Target, ShieldAlert, Trash2, Copy, Check } from 'lucide-react';

const ROLE_BADGE: Record<string, string> = {
  admin:     'bg-purple-50 text-purple-700 border-purple-200',
  manager:   'bg-blue-50 text-blue-700 border-blue-200',
  sales_rep: 'bg-gray-50 text-gray-700 border-gray-200',
};

const GOAL_TYPES: { key: GoalType; label: string; currency?: boolean }[] = [
  { key: 'revenue', label: 'Revenue', currency: true },
  { key: 'deals',   label: 'Deals won' },
  { key: 'leads',   label: 'New leads' },
  { key: 'calls',   label: 'Calls made' },
  { key: 'emails',  label: 'Emails sent' },
  { key: 'tasks',   label: 'Tasks completed' },
];

export default function TeamPage() {
  const { data: profile } = useProfile();
  const { data: members = [], isLoading } = useTeamMembers();
  const { data: perf = [] } = useTeamPerformance();
  const updateRole   = useUpdateUserRole();
  const toggleActive = useToggleUserActive();
  const deleteUser   = useDeleteUser();

  const [showInvite,     setShowInvite]     = useState(false);
  const [goalsFor,       setGoalsFor]       = useState<{ id: string; name: string } | null>(null);
  const [deleteConfirm,  setDeleteConfirm]  = useState<{ id: string; name: string } | null>(null);

  if (profile && !['admin', 'manager'].includes(profile.role)) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-24">
        <ShieldAlert className="h-10 w-10 text-muted-foreground mb-3" />
        <p className="text-sm font-medium text-foreground">Restricted</p>
        <p className="text-sm text-muted-foreground mt-1">Only admins and managers can access the Team module.</p>
      </div>
    );
  }

  const isAdmin = profile?.role === 'admin';
  const perfMap = Object.fromEntries(perf.map((p) => [p.userId, p]));
  const totalRevenue = perf.reduce((s, p) => s + p.revenue, 0);
  const totalDeals   = perf.reduce((s, p) => s + p.dealsWon, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Team</h1>
          <p className="text-sm text-muted-foreground">Manage team members, roles, workload, and monthly targets.</p>
        </div>
        {isAdmin && (
          <Button onClick={() => setShowInvite(true)}><Plus className="h-4 w-4 mr-2" />Invite member</Button>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Team members', value: members.length },
          { label: 'Active', value: members.filter((m) => m.isActive).length },
          { label: 'Deals won (all-time)', value: totalDeals },
          { label: 'Revenue won (all-time)', value: formatCurrency(totalRevenue) },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-xl font-bold text-foreground mt-1">{value}</p>
          </div>
        ))}
      </div>

      {/* Members */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {isLoading ? (
          <p className="px-6 py-8 text-sm text-muted-foreground">Loading...</p>
        ) : members.length === 0 ? (
          <p className="px-6 py-8 text-sm text-muted-foreground">No team members yet.</p>
        ) : (
          <div className="divide-y divide-border">
            {members.map((member) => {
              const stats = perfMap[member.id];
              const isSelf = member.id === profile?.id;
              return (
                <div key={member.id} className={cn('flex items-center gap-4 px-6 py-4 flex-wrap', !member.isActive && 'opacity-50')}>
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary flex-shrink-0">
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-[160px]">
                    <p className="text-sm font-medium text-foreground">
                      {member.name}
                      {isSelf && <span className="ml-1.5 text-xs text-muted-foreground">(you)</span>}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">{member.email}</p>
                    {member.lastLoginAt && (
                      <p className="text-[10px] text-muted-foreground/70">
                        Last seen {formatRelativeTime(member.lastLoginAt)}
                      </p>
                    )}
                  </div>

                  {isAdmin && !isSelf ? (
                    <Select value={member.role} onValueChange={(role) => role && updateRole.mutate({ id: member.id, role })}>
                      <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Admin</SelectItem>
                        <SelectItem value="manager">Manager</SelectItem>
                        <SelectItem value="sales_rep">Sales Rep</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <Badge variant="outline" className={cn('text-xs capitalize', ROLE_BADGE[member.role] ?? '')}>
                      {member.role.replace('_', ' ')}
                    </Badge>
                  )}

                  {!member.isActive && <Badge variant="outline" className="text-xs text-muted-foreground">Inactive</Badge>}

                  {/* Workload stats */}
                  <div className="flex items-center gap-5 ml-auto flex-wrap">
                    {[
                      { label: 'Leads', value: stats?.leadsAssigned ?? 0 },
                      { label: 'Deals won', value: stats?.dealsWon ?? 0 },
                      { label: 'Revenue', value: formatCurrency(stats?.revenue ?? 0) },
                      { label: 'Tasks done', value: stats?.tasksCompleted ?? 0 },
                      { label: 'Activities', value: stats?.activitiesLogged ?? 0 },
                    ].map(({ label, value }) => (
                      <div key={label} className="text-center min-w-[64px]">
                        <p className="text-sm font-semibold text-foreground">{value}</p>
                        <p className="text-[11px] text-muted-foreground">{label}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setGoalsFor({ id: member.id, name: member.name })}>
                      <Target className="h-3.5 w-3.5 mr-1" />Goals
                    </Button>
                    {isAdmin && !isSelf && (
                      <>
                        <Button
                          variant="ghost" size="sm"
                          className={cn('text-xs h-8', member.isActive ? 'text-muted-foreground hover:text-destructive' : 'text-green-600 hover:text-green-700')}
                          onClick={() => toggleActive.mutate({ id: member.id, isActive: !member.isActive })}
                          disabled={toggleActive.isPending}
                        >
                          {member.isActive ? 'Deactivate' : 'Reactivate'}
                        </Button>
                        <Button
                          variant="ghost" size="sm"
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteConfirm({ id: member.id, name: member.name })}
                          disabled={deleteUser.isPending}
                          title="Delete member"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <InviteDialog open={showInvite} onClose={() => setShowInvite(false)} />
      <GoalsDialog member={goalsFor} onClose={() => setGoalsFor(null)} />

      {/* Delete confirmation dialog */}
      <Dialog open={!!deleteConfirm} onOpenChange={(o) => !o && setDeleteConfirm(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Delete team member?</DialogTitle></DialogHeader>
          <div className="space-y-3 pt-1">
            <p className="text-sm text-muted-foreground">
              This will permanently delete <span className="font-medium text-foreground">{deleteConfirm?.name}</span> and remove their access.
              Their assigned leads and deals will be unassigned but preserved.
            </p>
            <p className="text-xs text-destructive/80 bg-destructive/5 rounded-lg px-3 py-2">
              This action cannot be undone. To temporarily block access, use Deactivate instead.
            </p>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
            <Button
              variant="destructive"
              disabled={deleteUser.isPending}
              onClick={async () => {
                if (!deleteConfirm) return;
                await deleteUser.mutateAsync(deleteConfirm.id);
                setDeleteConfirm(null);
              }}
            >
              {deleteUser.isPending ? 'Deleting...' : 'Delete member'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Invite dialog ──────────────────────────────────────────────────────────

function InviteDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const inviteUser = useInviteUser();
  const [form, setForm]         = useState({ name: '', email: '', password: '', role: 'sales_rep' });
  const [error, setError]       = useState('');
  const [created, setCreated]   = useState<{ name: string; email: string; password: string } | null>(null);
  const [copied, setCopied]     = useState(false);

  function handleClose() {
    setForm({ name: '', email: '', password: '', role: 'sales_rep' });
    setError('');
    setCreated(null);
    setCopied(false);
    onClose();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (form.password.length < 8 || !/[A-Z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      setError('Password must be at least 8 characters with 1 uppercase letter and 1 number');
      return;
    }
    try {
      await inviteUser.mutateAsync(form);
      setCreated({ name: form.name, email: form.email, password: form.password });
      setForm({ name: '', email: '', password: '', role: 'sales_rep' });
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Failed to invite user — check the API server is running');
    }
  }

  function copyCredentials() {
    if (!created) return;
    navigator.clipboard.writeText(`Login credentials for ${created.name}\nEmail: ${created.email}\nPassword: ${created.password}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{created ? 'Account created' : 'Invite team member'}</DialogTitle>
        </DialogHeader>

        {created ? (
          <div className="space-y-4 pt-2">
            <p className="text-sm text-muted-foreground">
              Share these credentials securely with <span className="font-medium text-foreground">{created.name}</span>.
            </p>
            <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2 font-mono text-sm">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground text-xs uppercase tracking-wider">Email</span>
                <span className="text-foreground">{created.email}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground text-xs uppercase tracking-wider">Password</span>
                <span className="text-foreground">{created.password}</span>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={copyCredentials}>
                {copied ? <Check className="h-4 w-4 mr-2 text-green-600" /> : <Copy className="h-4 w-4 mr-2" />}
                {copied ? 'Copied!' : 'Copy credentials'}
              </Button>
              <Button onClick={handleClose}>Done</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="inv-name">Full name *</Label>
              <Input id="inv-name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="Jane Smith" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-email">Email *</Label>
              <Input id="inv-email" type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} placeholder="jane@company.com" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-pw">Temporary password *</Label>
              <Input id="inv-pw" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} placeholder="Min 8 chars, 1 uppercase, 1 number" required />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={form.role} onValueChange={(v) => v && setForm((p) => ({ ...p, role: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="manager">Manager</SelectItem>
                  <SelectItem value="sales_rep">Sales Rep</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex justify-end gap-3 pt-1">
              <Button type="button" variant="outline" onClick={handleClose}>Cancel</Button>
              <Button type="submit" disabled={inviteUser.isPending || !form.name || !form.email || !form.password}>
                {inviteUser.isPending ? 'Creating...' : 'Create account'}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Goals dialog ───────────────────────────────────────────────────────────

function GoalsDialog({ member, onClose }: { member: { id: string; name: string } | null; onClose: () => void }) {
  const period = new Date().toISOString().slice(0, 7);
  const { data: goals = [] } = useGoalsWithActuals(period, member?.id);
  const upsertGoal = useUpsertGoal();
  const [targets, setTargets] = useState<Record<string, string>>({});
  const [savedKey, setSavedKey] = useState<string | null>(null);

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const g of goals) next[g.type] = String(g.targetValue);
    setTargets(next);
  }, [goals, member?.id]);

  if (!member) return null;
  const m = member;

  const goalMap = Object.fromEntries(goals.map((g) => [g.type, g]));

  async function handleSave(type: GoalType) {
    const value = parseFloat(targets[type] ?? '0') || 0;
    await upsertGoal.mutateAsync({ userId: m.id, type, targetValue: value, period });
    setSavedKey(type);
    setTimeout(() => setSavedKey((k) => (k === type ? null : k)), 1500);
  }

  return (
    <Dialog open={!!member} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Goals for {member.name} · {period}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 pt-2">
          {GOAL_TYPES.map(({ key, label, currency }) => {
            const g = goalMap[key];
            const current = g?.currentValue ?? 0;
            const target = parseFloat(targets[key] ?? '0') || 0;
            const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
            return (
              <div key={key} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-sm">{label}</Label>
                  <p className="text-xs text-muted-foreground">
                    {currency ? formatCurrency(current) : current} / {target > 0 ? (currency ? formatCurrency(target) : target) : '—'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <Input
                    type="number"
                    min="0"
                    className="w-28 h-8 text-xs"
                    value={targets[key] ?? ''}
                    onChange={(e) => setTargets((p) => ({ ...p, [key]: e.target.value }))}
                    onBlur={() => handleSave(key)}
                    placeholder="Target"
                  />
                </div>
                {savedKey === key && <p className="text-[11px] text-green-600">Saved</p>}
              </div>
            );
          })}
        </div>
        <div className="flex justify-end pt-2">
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
