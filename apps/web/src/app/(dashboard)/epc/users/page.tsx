'use client';

import { useState, useMemo } from 'react';
import {
  useEpcUsers, useCreateEpcUser, useUpdateEpcScopes, useUpdateEpcUserRole,
  useDeleteEpcUser, type EpcUser, type EpcScopeDef,
} from '@/hooks/useEpc';
import { cn } from '@/lib/utils';
import {
  Users, ShieldCheck, UserCheck, Database, Plus, X, ChevronDown, ChevronUp,
  Pencil, Trash2, KeyRound, Eye, EyeOff, CheckSquare, Square,
} from 'lucide-react';

// ─── helpers ─────────────────────────────────────────────────────────────────

function initials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

function groupScopes(scopes: EpcScopeDef[]) {
  const groups: Record<string, EpcScopeDef[]> = {};
  for (const s of scopes) {
    if (!groups[s.group]) groups[s.group] = [];
    groups[s.group].push(s);
  }
  return groups;
}

// ─── Stat card ───────────────────────────────────────────────────────────────

function StatCard({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: number; color: string }) {
  return (
    <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-4">
      <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0', color)}>
        <Icon className="h-5 w-5 text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground leading-none">{value}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
      </div>
    </div>
  );
}

// ─── Scope checkboxes ─────────────────────────────────────────────────────────

function ScopeEditor({
  allScopes,
  selected,
  onChange,
}: {
  allScopes: EpcScopeDef[];
  selected: string[];
  onChange: (s: string[]) => void;
}) {
  const groups = useMemo(() => groupScopes(allScopes), [allScopes]);
  const toggle = (key: string) =>
    onChange(selected.includes(key) ? selected.filter((s) => s !== key) : [...selected, key]);
  const selectAll = () => onChange(allScopes.map((s) => s.key));
  const clearAll = () => onChange([]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button onClick={selectAll} className="text-xs text-primary underline-offset-2 hover:underline">Select all</button>
        <span className="text-muted-foreground">·</span>
        <button onClick={clearAll} className="text-xs text-muted-foreground underline-offset-2 hover:underline">Clear all</button>
      </div>
      {Object.entries(groups).map(([group, defs]) => (
        <div key={group}>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">{group}</p>
          <div className="space-y-1.5">
            {defs.map((def) => {
              const checked = selected.includes(def.key);
              return (
                <label key={def.key} className="flex items-start gap-2.5 cursor-pointer group">
                  <span className="mt-0.5 flex-shrink-0">
                    {checked
                      ? <CheckSquare className="h-4 w-4 text-primary" />
                      : <Square className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />}
                  </span>
                  <input type="checkbox" checked={checked} onChange={() => toggle(def.key)} className="sr-only" />
                  <span className="text-sm leading-tight">
                    <span className="font-medium text-foreground">{def.label}</span>
                    <span className="block text-xs text-muted-foreground">{def.description}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Grant access form ────────────────────────────────────────────────────────

function GrantAccessForm({ allScopes, onClose }: { allScopes: EpcScopeDef[]; onClose: () => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [scopes, setScopes] = useState<string[]>([]);
  const [error, setError] = useState('');

  const createUser = useCreateEpcUser();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError('Name, email, and password are required.');
      return;
    }
    try {
      await createUser.mutateAsync({ name, email, password, isAdmin, scopes });
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Failed to create user.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Full name</label>
          <input
            value={name} onChange={(e) => setName(e.target.value)}
            placeholder="Jane Smith"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Email address</label>
          <input
            type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="jane@example.com"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-muted-foreground mb-1">Password</label>
        <div className="relative">
          <input
            type={showPw ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="Temporary password"
            className="w-full rounded-md border border-input bg-background px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
            {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <label className="flex items-center gap-2.5 cursor-pointer">
        {isAdmin
          ? <CheckSquare className="h-4 w-4 text-primary flex-shrink-0" />
          : <Square className="h-4 w-4 text-muted-foreground flex-shrink-0" />}
        <input type="checkbox" checked={isAdmin} onChange={(e) => setIsAdmin(e.target.checked)} className="sr-only" />
        <span className="text-sm font-medium text-foreground">Administrator</span>
        <span className="text-xs text-muted-foreground">(full EPC access, can manage users)</span>
      </label>

      {!isAdmin && (
        <div className="border border-border rounded-lg p-4 bg-muted/30">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Permissions</p>
          <ScopeEditor allScopes={allScopes} selected={scopes} onChange={setScopes} />
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex gap-2 pt-1">
        <button
          type="submit"
          disabled={createUser.isPending}
          className="px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
        >
          {createUser.isPending ? 'Creating…' : 'Grant access'}
        </button>
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-md border border-border text-sm font-medium hover:bg-muted/50">
          Cancel
        </button>
      </div>
    </form>
  );
}

// ─── User card ────────────────────────────────────────────────────────────────

function UserCard({ user, allScopes }: { user: EpcUser; allScopes: EpcScopeDef[] }) {
  const [editOpen, setEditOpen] = useState(false);
  const [accessOpen, setAccessOpen] = useState(false);
  const [editName, setEditName] = useState(user.name);
  const [editPassword, setEditPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [scopes, setScopes] = useState<string[]>(user.epcScopes);
  const [saveMsg, setSaveMsg] = useState('');

  const updateScopes = useUpdateEpcScopes(user.id);
  const updateRole = useUpdateEpcUserRole(user.id);
  const deleteUser = useDeleteEpcUser();

  const isAdmin = user.role === 'admin';

  const handleSaveAccess = async () => {
    try {
      await updateScopes.mutateAsync(scopes);
      setSaveMsg('Saved!');
      setTimeout(() => setSaveMsg(''), 2000);
    } catch {
      setSaveMsg('Failed to save.');
    }
  };

  const handleToggleAdmin = async () => {
    await updateRole.mutateAsync(!isAdmin);
  };

  const handleDelete = async () => {
    if (!confirm(`Delete ${user.name}? This cannot be undone.`)) return;
    await deleteUser.mutateAsync(user.id);
  };

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      {/* User header */}
      <div className="flex items-center gap-3 p-4">
        <div className={cn(
          'w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0',
          isAdmin ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
        )}>
          {initials(user.name)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground truncate">{user.name}</p>
          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className={cn(
            'text-xs px-2 py-0.5 rounded-full font-medium',
            isAdmin ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
          )}>
            {isAdmin ? 'Admin' : 'Standard'}
          </span>
          <span className="text-xs text-muted-foreground">{user.savedEpcRecords} records</span>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex border-t border-border">
        <button
          onClick={() => { setEditOpen((v) => !v); setAccessOpen(false); }}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors border-r border-border"
        >
          <Pencil className="h-3.5 w-3.5" />
          Edit
          {editOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>
        <button
          onClick={() => { setAccessOpen((v) => !v); setEditOpen(false); }}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors border-r border-border"
        >
          <KeyRound className="h-3.5 w-3.5" />
          Access
          {accessOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>
        <button
          onClick={handleDelete}
          disabled={deleteUser.isPending}
          className="px-4 flex items-center justify-center text-xs font-medium text-destructive/70 hover:bg-destructive/10 hover:text-destructive transition-colors disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Edit panel */}
      {editOpen && (
        <div className="border-t border-border p-4 bg-muted/20 space-y-3">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Name</label>
            <input
              value={editName} onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">New password (leave blank to keep)</label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'} value={editPassword} onChange={(e) => setEditPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-md border border-input bg-background px-3 py-1.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            {isAdmin
              ? <CheckSquare className="h-4 w-4 text-primary" />
              : <Square className="h-4 w-4 text-muted-foreground" />}
            <input type="checkbox" checked={isAdmin} onChange={handleToggleAdmin} className="sr-only" />
            <span className="text-sm">Administrator</span>
          </label>
          <button
            className="px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90"
            onClick={async () => {
              // name/password update not yet wired — placeholder
              setEditOpen(false);
            }}
          >
            Save changes
          </button>
        </div>
      )}

      {/* Access panel */}
      {accessOpen && (
        <div className="border-t border-border p-4 bg-muted/20">
          {isAdmin ? (
            <p className="text-sm text-muted-foreground">Admins automatically have all EPC permissions.</p>
          ) : (
            <>
              <ScopeEditor allScopes={allScopes} selected={scopes} onChange={setScopes} />
              <div className="flex items-center gap-2 mt-4">
                <button
                  onClick={handleSaveAccess}
                  disabled={updateScopes.isPending}
                  className="px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50"
                >
                  {updateScopes.isPending ? 'Saving…' : 'Save permissions'}
                </button>
                {saveMsg && <span className="text-xs text-muted-foreground">{saveMsg}</span>}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function EpcUsersPage() {
  const { data, isLoading, error } = useEpcUsers();
  const [showForm, setShowForm] = useState(false);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-6 w-6 rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <p className="text-destructive text-sm">Failed to load users. Make sure you have admin access.</p>
      </div>
    );
  }

  const { users = [], scopes = [], stats = { total: 0, admins: 0, standard: 0 } } = data ?? {};
  const totalRecords = users.reduce((s: number, u: EpcUser) => s + u.savedEpcRecords, 0);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">EPC User Access</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage who can access the EPC tool and what they can do.</p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? 'Cancel' : 'Grant access'}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={Users} label="Total users" value={stats.total} color="bg-blue-500" />
        <StatCard icon={ShieldCheck} label="Admins" value={stats.admins} color="bg-primary" />
        <StatCard icon={UserCheck} label="Standard users" value={stats.standard} color="bg-emerald-500" />
        <StatCard icon={Database} label="Saved records" value={totalRecords} color="bg-amber-500" />
      </div>

      {/* Grant access form */}
      {showForm && (
        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="text-base font-semibold text-foreground mb-4">Grant access to a person</h2>
          <GrantAccessForm allScopes={scopes} onClose={() => setShowForm(false)} />
        </div>
      )}

      {/* User list */}
      {users.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Users className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No users yet. Grant access to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {users.map((u: EpcUser) => (
            <UserCard key={u.id} user={u} allScopes={scopes} />
          ))}
        </div>
      )}
    </div>
  );
}
