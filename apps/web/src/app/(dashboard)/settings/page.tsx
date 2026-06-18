'use client';

import { useState, useRef, KeyboardEvent } from 'react';
import { useSession } from 'next-auth/react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  useProfile, useUpdateProfile, useChangePassword,
  useTeamMembers, useInviteUser, useUpdateUserRole, useToggleUserActive,
  useTenant, useUpdateTenant,
  useIcpConfig, useUpdateIcpConfig, useRescoreLeads,
  useWebhookConfig, useUpdateWebhookConfig,
  useBillingStatus, useUpgradePlan,
} from '@/hooks/useSettings';
import { cn, formatDate } from '@/lib/utils';
import { User, Users, Building2, Target, Check, X, Plus, RefreshCw, Webhook, Slack, CreditCard, Zap, Upload, SlidersHorizontal, Trash2, GripVertical, ChevronDown, Package, Pencil } from 'lucide-react';
import api from '@/lib/api';
import { useCustomFieldDefs, useCreateCustomFieldDef, useUpdateCustomFieldDef, useDeleteCustomFieldDef, type FieldDef } from '@/hooks/useCustomFields';
import { useProducts, useCreateProduct, useUpdateProduct, useDeleteProduct, type Product } from '@/hooks/useProducts';

// ─── Tag input component ──────────────────────────────────────────────────────

function TagInput({ tags, onChange, placeholder }: { tags: string[]; onChange: (t: string[]) => void; placeholder?: string }) {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  function add(value: string) {
    const v = value.trim().toLowerCase();
    if (v && !tags.includes(v)) onChange([...tags, v]);
    setInput('');
  }

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(input); }
    if (e.key === 'Backspace' && !input && tags.length > 0) onChange(tags.slice(0, -1));
  }

  return (
    <div
      className="min-h-10 flex flex-wrap gap-1.5 rounded-md border border-input bg-background px-3 py-2 cursor-text"
      onClick={() => inputRef.current?.focus()}
    >
      {tags.map((tag) => (
        <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary text-xs px-2 py-0.5">
          {tag}
          <button type="button" onClick={(e) => { e.stopPropagation(); onChange(tags.filter((t) => t !== tag)); }} className="hover:text-destructive">
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      <input
        ref={inputRef}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKey}
        onBlur={() => { if (input.trim()) add(input); }}
        placeholder={tags.length === 0 ? placeholder : ''}
        className="flex-1 min-w-24 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
      />
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const ROLE_BADGE: Record<string, string> = {
  admin:     'bg-purple-50 text-purple-700 border-purple-200',
  manager:   'bg-blue-50 text-blue-700 border-blue-200',
  sales_rep: 'bg-gray-50 text-gray-700 border-gray-200',
};

const PLAN_BADGE: Record<string, string> = {
  free:       'bg-gray-50 text-gray-700 border-gray-200',
  starter:    'bg-blue-50 text-blue-700 border-blue-200',
  growth:     'bg-green-50 text-green-700 border-green-200',
  enterprise: 'bg-purple-50 text-purple-700 border-purple-200',
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const { data: session } = useSession();
  const currentUserId = (session?.user as any)?.id ?? '';
  const currentRole   = (session?.user as any)?.role ?? '';
  const isAdmin = currentRole === 'admin';

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your profile, team, and workspace.</p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="flex-wrap">
          <TabsTrigger id="tour-settings-profile" value="profile"><User className="h-4 w-4 mr-1.5" />Profile</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger id="tour-settings-team" value="team"><Users className="h-4 w-4 mr-1.5" />Team</TabsTrigger>
          {isAdmin && <TabsTrigger value="workspace"><Building2 className="h-4 w-4 mr-1.5" />Workspace</TabsTrigger>}
          {isAdmin && <TabsTrigger id="tour-settings-icp" value="icp"><Target className="h-4 w-4 mr-1.5" />ICP</TabsTrigger>}
        {isAdmin && <TabsTrigger value="integrations"><Webhook className="h-4 w-4 mr-1.5" />Integrations</TabsTrigger>}
          {isAdmin && <TabsTrigger value="billing"><CreditCard className="h-4 w-4 mr-1.5" />Billing</TabsTrigger>}
          {isAdmin && <TabsTrigger value="customfields"><SlidersHorizontal className="h-4 w-4 mr-1.5" />Custom Fields</TabsTrigger>}
          {isAdmin && <TabsTrigger value="products"><Package className="h-4 w-4 mr-1.5" />Products</TabsTrigger>}
        </TabsList>

        <TabsContent value="profile"      className="mt-6"><ProfileTab /></TabsContent>
        <TabsContent value="security"     className="mt-6"><SecurityTab /></TabsContent>
        <TabsContent value="team"         className="mt-6"><TeamTab currentUserId={currentUserId} isAdmin={isAdmin} /></TabsContent>
        {isAdmin && <TabsContent value="workspace"    className="mt-6"><WorkspaceTab /></TabsContent>}
        {isAdmin && <TabsContent value="icp"          className="mt-6"><IcpTab /></TabsContent>}
        {isAdmin && <TabsContent value="integrations" className="mt-6"><IntegrationsTab /></TabsContent>}
        {isAdmin && <TabsContent value="billing"      className="mt-6"><BillingTab /></TabsContent>}
        {isAdmin && <TabsContent value="customfields" className="mt-6"><CustomFieldsTab /></TabsContent>}
        {isAdmin && <TabsContent value="products"     className="mt-6"><ProductsTab /></TabsContent>}
      </Tabs>
    </div>
  );
}

// ─── Profile tab ──────────────────────────────────────────────────────────────

function ProfileTab() {
  const { data: profile, isLoading } = useProfile();
  const updateProfile = useUpdateProfile();
  const [name, setName] = useState('');
  const [saved, setSaved] = useState(false);
  const [initialised, setInitialised] = useState(false);

  if (!isLoading && profile && !initialised) {
    setName(profile.name);
    setInitialised(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await updateProfile.mutateAsync({ name });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <div className="rounded-xl border border-border bg-card p-6 space-y-5">
      <p className="text-sm font-semibold text-foreground">Profile information</p>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : (
        <form onSubmit={handleSave} className="space-y-4 max-w-sm">
          <div className="space-y-1.5">
            <Label htmlFor="p-name">Display name</Label>
            <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label>Email address</Label>
            <Input value={profile?.email ?? ''} disabled className="bg-muted" />
            <p className="text-xs text-muted-foreground">Email cannot be changed.</p>
          </div>
          <div className="space-y-1.5">
            <Label>Role</Label>
            <div className="pt-0.5">
              <Badge variant="outline" className={cn('capitalize', ROLE_BADGE[profile?.role ?? ''] ?? '')}>
                {profile?.role?.replace('_', ' ')}
              </Badge>
            </div>
          </div>
          <div className="flex items-center gap-3 pt-1">
            <Button type="submit" disabled={updateProfile.isPending || !name.trim()}>
              {updateProfile.isPending ? 'Saving...' : 'Save changes'}
            </Button>
            {saved && <span className="flex items-center gap-1 text-sm text-green-600"><Check className="h-4 w-4" />Saved</span>}
          </div>
        </form>
      )}
    </div>
  );
}

// ─── Security tab ─────────────────────────────────────────────────────────────

function SecurityTab() {
  const changePassword = useChangePassword();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [error, setError]   = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (form.next !== form.confirm) { setError('New passwords do not match'); return; }
    if (form.next.length < 8) { setError('New password must be at least 8 characters'); return; }
    try {
      await changePassword.mutateAsync({ currentPassword: form.current, newPassword: form.next });
      setSuccess(true);
      setForm({ current: '', next: '', confirm: '' });
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Failed to change password');
    }
  }

  return (
    <div className="rounded-xl border border-border bg-card p-6 space-y-5">
      <p className="text-sm font-semibold text-foreground">Change password</p>
      <form onSubmit={handleSubmit} className="space-y-4 max-w-sm">
        <div className="space-y-1.5">
          <Label htmlFor="pw-cur">Current password</Label>
          <Input id="pw-cur" type="password" value={form.current} onChange={(e) => setForm((p) => ({ ...p, current: e.target.value }))} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pw-new">New password</Label>
          <Input id="pw-new" type="password" value={form.next} onChange={(e) => setForm((p) => ({ ...p, next: e.target.value }))} required />
          <p className="text-xs text-muted-foreground">Min 8 characters, must include uppercase and a number.</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pw-confirm">Confirm new password</Label>
          <Input id="pw-confirm" type="password" value={form.confirm} onChange={(e) => setForm((p) => ({ ...p, confirm: e.target.value }))} required />
        </div>
        {error   && <p className="text-sm text-destructive">{error}</p>}
        {success && <p className="flex items-center gap-1 text-sm text-green-600"><Check className="h-4 w-4" />Password updated</p>}
        <Button type="submit" disabled={changePassword.isPending || !form.current || !form.next || !form.confirm}>
          {changePassword.isPending ? 'Updating...' : 'Update password'}
        </Button>
      </form>
    </div>
  );
}

// ─── Team tab ─────────────────────────────────────────────────────────────────

function TeamTab({ currentUserId, isAdmin }: { currentUserId: string; isAdmin: boolean }) {
  const { data: members = [], isLoading } = useTeamMembers();
  const updateRole   = useUpdateUserRole();
  const toggleActive = useToggleUserActive();
  const [showInvite, setShowInvite] = useState(false);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <p className="text-sm font-semibold text-foreground">
            {members.length} team member{members.length !== 1 ? 's' : ''}
          </p>
          {isAdmin && (
            <Button size="sm" onClick={() => setShowInvite(true)}>
              <Plus className="h-4 w-4 mr-1" />Invite user
            </Button>
          )}
        </div>

        {isLoading ? (
          <p className="px-6 py-8 text-sm text-muted-foreground">Loading...</p>
        ) : (
          <div className="divide-y divide-border">
            {members.map((member) => (
              <div key={member.id} className={cn('flex items-center gap-4 px-6 py-3.5 flex-wrap', !member.isActive && 'opacity-50')}>
                <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary flex-shrink-0">
                  {member.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {member.name}
                    {member.id === currentUserId && <span className="ml-1.5 text-xs text-muted-foreground">(you)</span>}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{member.email}</p>
                </div>

                {isAdmin && member.id !== currentUserId ? (
                  <Select value={member.role} onValueChange={(role) => updateRole.mutate({ id: member.id, role })}>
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

                {!member.isActive && (
                  <Badge variant="outline" className="text-xs text-muted-foreground">Inactive</Badge>
                )}

                {isAdmin && member.id !== currentUserId && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn('text-xs h-8', member.isActive ? 'text-muted-foreground hover:text-destructive' : 'text-green-600 hover:text-green-700')}
                    onClick={() => toggleActive.mutate({ id: member.id, isActive: !member.isActive })}
                    disabled={toggleActive.isPending}
                  >
                    {member.isActive ? 'Deactivate' : 'Reactivate'}
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <InviteDialog open={showInvite} onClose={() => setShowInvite(false)} />
    </div>
  );
}

function InviteDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const inviteUser = useInviteUser();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'sales_rep' });
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (form.password.length < 8 || !/[A-Z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      setError('Password must be at least 8 characters with 1 uppercase letter and 1 number');
      return;
    }
    try {
      await inviteUser.mutateAsync(form);
      onClose();
      setForm({ name: '', email: '', password: '', role: 'sales_rep' });
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Failed to invite user — check the API server is running');
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Invite team member</DialogTitle></DialogHeader>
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
            <Input id="inv-pw" type="password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} placeholder="Min 8 chars, 1 uppercase, 1 number" required />
          </div>
          <div className="space-y-1.5">
            <Label>Role</Label>
            <Select value={form.role} onValueChange={(v) => setForm((p) => ({ ...p, role: v }))}>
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
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={inviteUser.isPending || !form.name || !form.email || !form.password}>
              {inviteUser.isPending ? 'Inviting...' : 'Create account'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Workspace tab ────────────────────────────────────────────────────────────

function WorkspaceTab() {
  const { data: tenant, isLoading } = useTenant();
  const updateTenant = useUpdateTenant();
  const [name,         setName]         = useState('');
  const [logoUrl,      setLogoUrl]      = useState('');
  const [primaryColor, setPrimaryColor] = useState('#6366f1');
  const [saved,        setSaved]        = useState(false);
  const [colorError,   setColorError]   = useState('');
  const [initialised,  setInitialised]  = useState(false);
  const [uploading,    setUploading]    = useState(false);
  const [uploadError,  setUploadError]  = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  if (!isLoading && tenant && !initialised) {
    setName(tenant.name);
    setLogoUrl(tenant.logoUrl ?? '');
    setPrimaryColor(tenant.primaryColor ?? '#6366f1');
    setInitialised(true);
  }

  function handleColorChange(v: string) {
    setPrimaryColor(v);
    setColorError(/^#[0-9a-fA-F]{6}$/.test(v) ? '' : 'Must be a 6-digit hex color e.g. #6366f1');
  }

  async function handleLogoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('logo', file);
      const { data } = await api.post('/auth/tenant/logo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setLogoUrl(data.logoUrl);
    } catch (err: any) {
      setUploadError(err.response?.data?.error ?? 'Upload failed');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (colorError) return;
    await updateTenant.mutateAsync({
      name,
      logoUrl:      logoUrl.trim() || null,
      primaryColor: primaryColor || null,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <div className="space-y-5">
      {/* Workspace details */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-5">
        <p className="text-sm font-semibold text-foreground">Workspace details</p>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : (
          <form onSubmit={handleSave} className="space-y-4 max-w-sm">
            <div className="space-y-1.5">
              <Label htmlFor="ws-name">Company name</Label>
              <Input id="ws-name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Plan</Label>
              <div className="flex items-center gap-2 pt-0.5">
                <Badge variant="outline" className={cn('capitalize', PLAN_BADGE[tenant?.plan ?? ''] ?? '')}>
                  {tenant?.plan}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Created {tenant ? formatDate(tenant.createdAt) : ''}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3 pt-1">
              <Button type="submit" disabled={updateTenant.isPending || !name.trim() || !!colorError}>
                {updateTenant.isPending ? 'Saving...' : 'Save changes'}
              </Button>
              {saved && <span className="flex items-center gap-1 text-sm text-green-600"><Check className="h-4 w-4" />Saved</span>}
            </div>
          </form>
        )}
      </div>

      {/* White-label branding */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-5">
        <div>
          <p className="text-sm font-semibold text-foreground">White-label branding</p>
          <p className="text-xs text-muted-foreground mt-1">Customize the CRM appearance for your team or clients.</p>
        </div>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : (
          <div className="space-y-4 max-w-sm">
            <div className="space-y-1.5">
              <Label>Logo</Label>
              <div className="flex items-center gap-2">
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif,image/svg+xml,image/webp" className="hidden" onChange={handleLogoFile} />
                <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
                  <Upload className="h-3.5 w-3.5 mr-1.5" />{uploading ? 'Uploading...' : 'Upload file'}
                </Button>
                <span className="text-xs text-muted-foreground">or</span>
                <Input
                  id="ws-logo"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://your-company.com/logo.png"
                  className="flex-1"
                />
              </div>
              {uploadError && <p className="text-xs text-destructive">{uploadError}</p>}
              <p className="text-xs text-muted-foreground">Shown in the sidebar header. Max 2 MB. Leave blank to use default.</p>
              {logoUrl && (
                <div className="mt-2 flex items-center gap-2">
                  <img src={logoUrl} alt="Logo preview" className="h-8 max-w-[160px] object-contain rounded" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                </div>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ws-color">Primary color</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={primaryColor.match(/^#[0-9a-fA-F]{6}$/) ? primaryColor : '#6366f1'}
                  onChange={(e) => handleColorChange(e.target.value)}
                  className="h-9 w-12 rounded border border-input cursor-pointer p-0.5 bg-background"
                />
                <Input
                  id="ws-color"
                  value={primaryColor}
                  onChange={(e) => handleColorChange(e.target.value)}
                  placeholder="#6366f1"
                  className="flex-1"
                />
              </div>
              {colorError && <p className="text-xs text-destructive">{colorError}</p>}
              <p className="text-xs text-muted-foreground">Used for buttons, links, and accents.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ws-custom-domain">Custom domain</Label>
              <Input
                id="ws-custom-domain"
                value={(tenant as any)?.customDomain ?? ''}
                disabled
                className="bg-muted"
                placeholder="crm.yourcompany.com"
              />
              <p className="text-xs text-muted-foreground">Point a CNAME to this server, then contact support to activate.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Integrations tab ────────────────────────────────────────────────────────

const ALL_WEBHOOK_EVENTS = [
  { value: 'lead.created',       label: 'Lead created' },
  { value: 'lead.updated',       label: 'Lead updated' },
  { value: 'lead.deleted',       label: 'Lead deleted' },
  { value: 'deal.created',       label: 'Deal created' },
  { value: 'deal.stage_changed', label: 'Deal stage changed' },
  { value: 'deal.won',           label: 'Deal won' },
  { value: 'task.created',       label: 'Task created' },
  { value: 'task.completed',     label: 'Task completed' },
  { value: 'email.opened',       label: 'Email opened' },
  { value: 'email.clicked',      label: 'Email clicked' },
];

function IntegrationsTab() {
  const { data: config, isLoading } = useWebhookConfig();
  const updateConfig = useUpdateWebhookConfig();

  const [slackUrl,    setSlackUrl]    = useState('');
  const [webhookUrl,  setWebhookUrl]  = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [events,      setEvents]      = useState<string[]>([]);
  const [loaded,      setLoaded]      = useState(false);
  const [saved,       setSaved]       = useState(false);

  if (!isLoading && config && !loaded) {
    setWebhookUrl(config.url ?? '');
    setWebhookSecret(config.secret ?? '');
    setEvents(config.events ?? []);
    setLoaded(true);
  }

  function toggleEvent(v: string) {
    setEvents((p) => p.includes(v) ? p.filter((x) => x !== v) : [...p, v]);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await updateConfig.mutateAsync({ url: webhookUrl, secret: webhookSecret || undefined, events });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <div className="space-y-5">
      {/* Slack */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Slack className="h-4 w-4 text-foreground" />
          <p className="text-sm font-semibold text-foreground">Slack notifications</p>
        </div>
        <p className="text-xs text-muted-foreground">
          Get notified in Slack when a lead opens your email, a deal is won, or a stage changes.
          Create an <a href="https://api.slack.com/messaging/webhooks" target="_blank" rel="noopener noreferrer" className="text-primary underline">Incoming Webhook</a> in your Slack workspace, or set <code className="bg-muted rounded px-1 text-xs">SLACK_WEBHOOK_URL</code> in your server env.
        </p>
        <div className="space-y-1.5 max-w-sm">
          <Label htmlFor="slack-url">Slack webhook URL</Label>
          <Input
            id="slack-url"
            value={slackUrl}
            onChange={(e) => setSlackUrl(e.target.value)}
            placeholder="https://hooks.slack.com/services/..."
          />
          <p className="text-xs text-muted-foreground">Per-tenant webhook coming soon. For now, set <code className="bg-muted rounded px-1 text-xs">SLACK_WEBHOOK_URL</code> in your API .env.</p>
        </div>
      </div>

      {/* Outbound webhooks */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Webhook className="h-4 w-4 text-foreground" />
          <p className="text-sm font-semibold text-foreground">Outbound webhooks</p>
        </div>
        <p className="text-xs text-muted-foreground">
          My-TSL CRM will POST a signed JSON payload to your URL on the selected events. Verify using the <code className="bg-muted rounded px-1 text-xs">X-MYTSL-Signature</code> header (HMAC-SHA256).
        </p>
        {isLoading ? <p className="text-sm text-muted-foreground">Loading...</p> : (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5 max-w-sm">
              <Label htmlFor="wh-url">Webhook URL</Label>
              <Input id="wh-url" value={webhookUrl} onChange={(e) => setWebhookUrl(e.target.value)} placeholder="https://your-server.com/webhook" />
            </div>
            <div className="space-y-1.5 max-w-sm">
              <Label htmlFor="wh-secret">Secret (optional)</Label>
              <Input id="wh-secret" type="password" value={webhookSecret} onChange={(e) => setWebhookSecret(e.target.value)} placeholder="Used to sign payloads" />
            </div>
            <div className="space-y-2">
              <Label>Events to send</Label>
              <div className="grid grid-cols-2 gap-2">
                {ALL_WEBHOOK_EVENTS.map(({ value, label }) => (
                  <label key={value} className="flex items-center gap-2 text-sm cursor-pointer">
                    <input type="checkbox" checked={events.includes(value)} onChange={() => toggleEvent(value)} className="rounded" />
                    {label}
                  </label>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button type="submit" disabled={updateConfig.isPending}>
                {updateConfig.isPending ? 'Saving...' : 'Save webhooks'}
              </Button>
              {saved && <span className="flex items-center gap-1 text-sm text-green-600"><Check className="h-4 w-4" />Saved</span>}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ─── ICP config tab ───────────────────────────────────────────────────────────

function IcpTab() {
  const { data: icp, isLoading } = useIcpConfig();
  const updateIcp = useUpdateIcpConfig();
  const rescore   = useRescoreLeads();

  const [industries,   setIndustries]   = useState<string[]>([]);
  const [companySizes, setCompanySizes] = useState<string[]>([]);
  const [locations,    setLocations]    = useState<string[]>([]);
  const [techKeywords, setTechKeywords] = useState<string[]>([]);
  const [loaded,    setLoaded]    = useState(false);
  const [saved,     setSaved]     = useState(false);
  const [rescored,  setRescored]  = useState(false);

  if (!isLoading && icp && !loaded) {
    setIndustries(icp.industries ?? []);
    setCompanySizes(icp.companySizes ?? []);
    setLocations(icp.locations ?? []);
    setTechKeywords(icp.techKeywords ?? []);
    setLoaded(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await updateIcp.mutateAsync({ industries, companySizes, locations, techKeywords });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  async function handleRescore() {
    await rescore.mutateAsync();
    setRescored(true);
    setTimeout(() => setRescored(false), 3000);
  }

  return (
    <div className="rounded-xl border border-border bg-card p-6 space-y-5">
      <div>
        <p className="text-sm font-semibold text-foreground">Ideal Customer Profile (ICP)</p>
        <p className="text-xs text-muted-foreground mt-1">
          Leads are scored 0–100 based on how well they match your ICP.
          Type a value and press <kbd className="bg-muted border border-border rounded px-1 text-xs">Enter</kbd> to add a tag.
        </p>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : (
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Target industries</Label>
            <TagInput tags={industries} onChange={setIndustries} placeholder="saas, fintech, healthcare — press Enter to add" />
          </div>
          <div className="space-y-1.5">
            <Label>Company sizes</Label>
            <TagInput tags={companySizes} onChange={setCompanySizes} placeholder="1-10, 11-50, 51-200" />
          </div>
          <div className="space-y-1.5">
            <Label>Target locations</Label>
            <TagInput tags={locations} onChange={setLocations} placeholder="india, mumbai, delhi, bangalore" />
          </div>
          <div className="space-y-1.5">
            <Label>Tech stack keywords</Label>
            <TagInput tags={techKeywords} onChange={setTechKeywords} placeholder="react, shopify, hubspot, stripe" />
          </div>

          <div className="flex items-center gap-3 pt-1 flex-wrap">
            <Button type="submit" disabled={updateIcp.isPending}>
              {updateIcp.isPending ? 'Saving...' : 'Save ICP'}
            </Button>
            <Button type="button" variant="outline" disabled={rescore.isPending} onClick={handleRescore}>
              <RefreshCw className={cn('h-4 w-4 mr-2', rescore.isPending && 'animate-spin')} />
              {rescore.isPending ? 'Rescoring...' : 'Rescore all leads'}
            </Button>
            {saved    && <span className="flex items-center gap-1 text-sm text-green-600"><Check className="h-4 w-4" />Saved</span>}
            {rescored && <span className="flex items-center gap-1 text-sm text-green-600"><Check className="h-4 w-4" />Rescoring in background</span>}
          </div>
        </form>
      )}
    </div>
  );
}

// ─── Billing tab ──────────────────────────────────────────────────────────────

const PLAN_DETAILS = [
  { key: 'free',       name: 'Free',       price: '₹0',    leads: '100',    users: '1',  color: 'border-gray-200' },
  { key: 'starter',    name: 'Starter',    price: '₹999',  leads: '1,000',  users: '3',  color: 'border-blue-200' },
  { key: 'growth',     name: 'Growth',     price: '₹2,999',leads: '10,000', users: '10', color: 'border-green-200' },
  { key: 'enterprise', name: 'Enterprise', price: 'Custom',leads: 'Unlimited', users: 'Unlimited', color: 'border-purple-200' },
];

function BillingTab() {
  const { data: billing, isLoading } = useBillingStatus();
  const upgrade = useUpgradePlan();
  const [upgrading, setUpgrading] = useState<string | null>(null);

  async function handleUpgrade(planKey: string) {
    if (planKey === 'enterprise') { window.open('mailto:sales@bdcrm.com?subject=Enterprise Plan', '_blank'); return; }
    setUpgrading(planKey);
    try { await upgrade.mutateAsync(planKey); } finally { setUpgrading(null); }
  }

  return (
    <div className="space-y-5">
      {/* Current plan */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-foreground">Current plan</p>
          {billing?.inTrial && (
            <Badge variant="outline" className="bg-blue-50 text-blue-600 border-blue-200 text-xs">
              Trial — {billing.trialDaysLeft} days left
            </Badge>
          )}
        </div>
        {isLoading ? <p className="text-sm text-muted-foreground">Loading...</p> : (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Zap className="h-5 w-5 text-primary" />
              <div>
                <p className="font-semibold text-foreground capitalize">{billing?.plan.name} Plan</p>
                <p className="text-xs text-muted-foreground">{billing?.plan.leadLimit === -1 ? 'Unlimited' : billing?.plan.leadLimit?.toLocaleString()} leads · {billing?.plan.price === 0 ? 'Free' : `₹${billing?.plan.price}/mo`}</p>
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Leads used</span>
                <span>{billing?.usage.leadCount} / {billing?.plan.leadLimit === -1 ? '∞' : billing?.plan.leadLimit?.toLocaleString()}</span>
              </div>
              {billing?.plan.leadLimit !== -1 && (
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div className={cn('h-full rounded-full transition-all', (billing?.leadUsagePct ?? 0) > 80 ? 'bg-red-500' : 'bg-primary')}
                    style={{ width: `${billing?.leadUsagePct ?? 0}%` }} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Plan cards */}
      <div className="grid grid-cols-2 gap-4">
        {PLAN_DETAILS.map(plan => {
          const isCurrent = billing?.plan.key === plan.key;
          return (
            <div key={plan.key} className={cn('rounded-xl border-2 bg-card p-5 space-y-3 transition-all', isCurrent ? 'border-primary' : plan.color)}>
              <div className="flex items-center justify-between">
                <p className="font-semibold text-foreground">{plan.name}</p>
                {isCurrent && <Badge className="text-xs bg-primary text-primary-foreground">Current</Badge>}
              </div>
              <p className="text-2xl font-bold text-foreground">{plan.price}<span className="text-sm font-normal text-muted-foreground">{plan.price !== 'Custom' ? '/mo' : ''}</span></p>
              <ul className="space-y-1">
                <li className="text-xs text-muted-foreground">✓ {plan.leads} leads</li>
                <li className="text-xs text-muted-foreground">✓ {plan.users} user{plan.users !== '1' ? 's' : ''}</li>
              </ul>
              {!isCurrent && (
                <Button size="sm" className="w-full" variant={plan.key === 'enterprise' ? 'outline' : 'default'}
                  onClick={() => handleUpgrade(plan.key)} disabled={upgrading === plan.key}>
                  {upgrading === plan.key ? 'Upgrading...' : plan.key === 'enterprise' ? 'Contact sales' : `Upgrade to ${plan.name}`}
                </Button>
              )}
            </div>
          );
        })}
      </div>

      <p className="text-xs text-muted-foreground text-center">
        Razorpay payment integration coming soon. Contact <a href="mailto:sales@bdcrm.com" className="text-primary underline">sales@bdcrm.com</a> to upgrade your plan.
      </p>
    </div>
  );
}

// ─── Custom Fields tab ────────────────────────────────────────────────────────

const FIELD_TYPES = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'date', label: 'Date' },
  { value: 'select', label: 'Dropdown' },
  { value: 'checkbox', label: 'Checkbox' },
];

function FieldRow({ field }: { field: FieldDef }) {
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState(field.label);
  const [type, setType] = useState(field.type);
  const [options, setOptions] = useState(field.options.join(', '));
  const [isRequired, setIsRequired] = useState(field.isRequired);
  const update = useUpdateCustomFieldDef(field.id);
  const del = useDeleteCustomFieldDef();

  async function save() {
    await update.mutateAsync({ label, type, options: options.split(',').map((o) => o.trim()).filter(Boolean), isRequired });
    setEditing(false);
  }

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3">
        <GripVertical className="h-4 w-4 text-muted-foreground flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground">{field.label}</p>
          <p className="text-xs text-muted-foreground">{field.name} · {FIELD_TYPES.find((t) => t.value === field.type)?.label ?? field.type}{field.isRequired ? ' · Required' : ''}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setEditing((v) => !v)} className="text-xs text-muted-foreground hover:text-foreground border border-border rounded px-2 py-1 hover:bg-muted/50">
            {editing ? 'Cancel' : 'Edit'}
          </button>
          <button
            onClick={() => { if (confirm(`Delete "${field.label}"? Values on all leads will be lost.`)) del.mutate(field.id); }}
            className="text-muted-foreground hover:text-destructive p-1 rounded hover:bg-destructive/10"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {editing && (
        <div className="border-t border-border p-4 bg-muted/20 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Label</label>
              <input value={label} onChange={(e) => setLabel(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Type</label>
              <select value={type} onChange={(e) => setType(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                {FIELD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
          </div>
          {type === 'select' && (
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Options (comma-separated)</label>
              <input value={options} onChange={(e) => setOptions(e.target.value)} placeholder="Option 1, Option 2, Option 3" className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
          )}
          <label className="flex items-center gap-2 cursor-pointer text-sm">
            <input type="checkbox" checked={isRequired} onChange={(e) => setIsRequired(e.target.checked)} className="rounded" />
            Required field
          </label>
          <button onClick={save} disabled={update.isPending} className="px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50">
            {update.isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
      )}
    </div>
  );
}

function CustomFieldsTab() {
  const { data: fields = [], isLoading } = useCustomFieldDefs();
  const [showAdd, setShowAdd] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('text');
  const [newOptions, setNewOptions] = useState('');
  const [newRequired, setNewRequired] = useState(false);
  const [error, setError] = useState('');
  const create = useCreateCustomFieldDef();

  function autoSlug(label: string) {
    return label.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await create.mutateAsync({
        name: newName || autoSlug(newLabel),
        label: newLabel,
        type: newType as any,
        options: newOptions.split(',').map((o) => o.trim()).filter(Boolean),
        isRequired: newRequired,
        order: fields.length,
      });
      setShowAdd(false);
      setNewLabel(''); setNewName(''); setNewType('text'); setNewOptions(''); setNewRequired(false);
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Failed to create field.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold text-foreground">Custom Fields</p>
          <p className="text-sm text-muted-foreground mt-0.5">Add extra fields to every lead form. Values are stored per-lead.</p>
        </div>
        <button onClick={() => setShowAdd((v) => !v)} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90">
          <Plus className="h-4 w-4" /> Add field
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleCreate} className="border border-border rounded-xl p-4 bg-muted/20 space-y-3">
          <p className="text-sm font-medium text-foreground">New field</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Label *</label>
              <input
                value={newLabel}
                onChange={(e) => { setNewLabel(e.target.value); setNewName(autoSlug(e.target.value)); }}
                placeholder="e.g. Contract Value"
                required
                className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Field key (auto)</label>
              <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="contract_value" className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring font-mono" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Type</label>
            <select value={newType} onChange={(e) => setNewType(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
              {FIELD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          {newType === 'select' && (
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Options (comma-separated)</label>
              <input value={newOptions} onChange={(e) => setNewOptions(e.target.value)} placeholder="Small, Medium, Large" className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
          )}
          <label className="flex items-center gap-2 cursor-pointer text-sm">
            <input type="checkbox" checked={newRequired} onChange={(e) => setNewRequired(e.target.checked)} className="rounded" />
            Required field
          </label>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={create.isPending} className="px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50">
              {create.isPending ? 'Creating…' : 'Create field'}
            </button>
            <button type="button" onClick={() => setShowAdd(false)} className="px-3 py-1.5 rounded-md border border-border text-xs font-medium hover:bg-muted/50">
              Cancel
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading…</div>
      ) : fields.length === 0 ? (
        <div className="border border-dashed border-border rounded-xl p-8 text-center space-y-2">
          <SlidersHorizontal className="h-8 w-8 text-muted-foreground mx-auto opacity-40" />
          <p className="text-sm text-muted-foreground">No custom fields yet. Add fields to capture extra data on every lead.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {fields.map((f) => <FieldRow key={f.id} field={f} />)}
        </div>
      )}
    </div>
  );
}

// ─── Products Tab ─────────────────────────────────────────────────────────────

const CURRENCIES_LIST = ['INR', 'USD', 'EUR', 'GBP', 'AED'];
const emptyProduct = () => ({ name: '', description: '', price: 0, unit: 'item', currency: 'INR', category: '' });

function ProductFormFields({ form, setForm, categories }: { form: any; setForm: (fn: (p: any) => any) => void; categories: string[] }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="col-span-2 space-y-1.5">
        <Label>Name *</Label>
        <Input value={form.name} onChange={e => setForm((p: any) => ({ ...p, name: e.target.value }))} placeholder="e.g. SEO Audit" required />
      </div>
      <div className="col-span-2 space-y-1.5">
        <Label>Description</Label>
        <Input value={form.description} onChange={e => setForm((p: any) => ({ ...p, description: e.target.value }))} placeholder="Short description" />
      </div>
      <div className="space-y-1.5">
        <Label>Price *</Label>
        <Input type="number" min="0" step="0.01" value={form.price} onChange={e => setForm((p: any) => ({ ...p, price: e.target.value }))} required />
      </div>
      <div className="space-y-1.5">
        <Label>Currency</Label>
        <Select value={form.currency} onValueChange={v => setForm((p: any) => ({ ...p, currency: v }))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>{CURRENCIES_LIST.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label>Unit</Label>
        <Input value={form.unit} onChange={e => setForm((p: any) => ({ ...p, unit: e.target.value }))} placeholder="item / hr / month" />
      </div>
      <div className="space-y-1.5">
        <Label>Category</Label>
        <Input value={form.category} onChange={e => setForm((p: any) => ({ ...p, category: e.target.value }))} placeholder="e.g. Services" list="cat-list" />
        <datalist id="cat-list">{categories.map(c => <option key={c} value={c} />)}</datalist>
      </div>
    </div>
  );
}

function ProductsTab() {
  const { data: products = [], isLoading } = useProducts();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm]             = useState(emptyProduct());
  const [editId, setEditId]         = useState<string | null>(null);
  const [editForm, setEditForm]     = useState(emptyProduct());

  function openEdit(p: Product) {
    setEditId(p.id);
    setEditForm({ name: p.name, description: p.description ?? '', price: Number(p.price), unit: p.unit, currency: p.currency, category: p.category ?? '' });
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await createProduct.mutateAsync({ ...form, price: Number(form.price) });
      setShowCreate(false); setForm(emptyProduct());
    } catch {}
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editId) return;
    try {
      await updateProduct.mutateAsync({ id: editId, ...editForm, price: Number(editForm.price) });
      setEditId(null);
    } catch {}
  }

  const fmtPrice = (price: number, currency: string) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2 }).format(price);

  const categories = [...new Set(products.map(p => p.category).filter(Boolean))] as string[];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-foreground">Product Catalog</h3>
          <p className="text-sm text-muted-foreground">Products and services available in the quote builder</p>
        </div>
        <Button size="sm" onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4 mr-1.5" /> Add product
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-16 bg-muted animate-pulse rounded-xl" />)}</div>
      ) : products.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center space-y-2">
          <Package className="h-8 w-8 text-muted-foreground mx-auto opacity-40" />
          <p className="text-sm text-muted-foreground">No products yet — add your services and products to use in quotes</p>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs text-muted-foreground uppercase tracking-wide">
              <tr>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Category</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-left">Unit</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 w-20" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {products.map(p => (
                <tr key={p.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{p.name}</p>
                    {p.description && <p className="text-xs text-muted-foreground truncate max-w-xs">{p.description}</p>}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{p.category || '—'}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{fmtPrice(Number(p.price), p.currency)}</td>
                  <td className="px-4 py-3 text-muted-foreground">/ {p.unit}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => updateProduct.mutate({ id: p.id, isActive: !p.isActive })}
                      className={`text-xs px-2 py-0.5 rounded-full border font-medium transition-colors ${p.isActive ? 'text-green-700 border-green-200 bg-green-50' : 'text-muted-foreground border-border bg-muted'}`}
                    >
                      {p.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(p)} className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => { if (confirm(`Delete "${p.name}"?`)) deleteProduct.mutate(p.id); }}
                        className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-red-500 transition-colors">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={showCreate} onOpenChange={o => !o && setShowCreate(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Add Product</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3 pt-2">
            <ProductFormFields form={form} setForm={setForm} categories={categories} />
            <div className="flex justify-end gap-3 pt-1">
              <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button type="submit" disabled={createProduct.isPending || !form.name}>{createProduct.isPending ? 'Saving…' : 'Add product'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editId} onOpenChange={o => !o && setEditId(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Edit Product</DialogTitle></DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-3 pt-2">
            <ProductFormFields form={editForm} setForm={setEditForm} categories={categories} />
            <div className="flex justify-end gap-3 pt-1">
              <Button type="button" variant="outline" onClick={() => setEditId(null)}>Cancel</Button>
              <Button type="submit" disabled={updateProduct.isPending || !editForm.name}>{updateProduct.isPending ? 'Saving…' : 'Save changes'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
