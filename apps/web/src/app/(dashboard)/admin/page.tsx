'use client';

import { useQuery } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { formatDate, formatRelativeTime } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Shield, Users, Building2, TrendingUp, Activity, Database, Mail, CheckCircle2 } from 'lucide-react';

function useAdminStats() {
  return useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const { data } = await api.get('/admin/stats');
      return data as any;
    },
    refetchInterval: 30_000,
  });
}

function StatCard({ icon, label, value, sub, color = 'text-primary' }: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <div className={`h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center ${color}`}>
          {icon}
        </div>
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

export default function AdminPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const { data: stats, isLoading } = useAdminStats();

  if (session && (session.user as any)?.role !== 'admin') {
    return (
      <div className="p-8 text-center space-y-3">
        <Shield className="h-10 w-10 text-muted-foreground mx-auto" />
        <p className="font-semibold text-foreground">Admin access required</p>
        <p className="text-sm text-muted-foreground">This panel is only accessible to administrators.</p>
      </div>
    );
  }

  if (isLoading) return (
    <div className="space-y-5">
      <div className="h-8 w-48 bg-muted animate-pulse rounded" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[...Array(8)].map((_, i) => <div key={i} className="h-28 bg-muted animate-pulse rounded-xl" />)}
      </div>
    </div>
  );

  const s = stats ?? {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <Shield className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Admin Panel</h1>
          <p className="text-sm text-muted-foreground">System-wide statistics and tenant management</p>
        </div>
        <div className="ml-auto">
          <Badge variant="outline" className="text-xs text-green-700 border-green-200 bg-green-50">
            Super Admin
          </Badge>
        </div>
      </div>

      {/* System stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard icon={<Building2 className="h-5 w-5" />} label="Total Tenants"  value={s.totalTenants ?? 0}  sub="Registered workspaces" />
        <StatCard icon={<Users       className="h-5 w-5" />} label="Total Users"   value={s.totalUsers   ?? 0}  sub="Across all tenants" />
        <StatCard icon={<Activity    className="h-5 w-5" />} label="Total Leads"   value={s.totalLeads   ?? 0}  sub="All CRM leads" />
        <StatCard icon={<TrendingUp  className="h-5 w-5" />} label="Total Deals"   value={s.totalDeals   ?? 0}  sub="Pipeline deals" />
        <StatCard icon={<Mail        className="h-5 w-5" />} label="Emails Sent"   value={s.totalEmails  ?? 0}  sub="All time" color="text-purple-600" />
        <StatCard icon={<CheckCircle2 className="h-5 w-5" />} label="Tasks Created" value={s.totalTasks  ?? 0}  sub="All tenants" color="text-green-600" />
        <StatCard icon={<Database    className="h-5 w-5" />} label="Activities"    value={s.totalActivities ?? 0} sub="Logged events" color="text-orange-600" />
        <StatCard icon={<Activity    className="h-5 w-5" />} label="Active Today"  value={s.activeToday  ?? 0}  sub="Users active today" color="text-blue-600" />
      </div>

      {/* Tenant list */}
      {s.tenants && s.tenants.length > 0 && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <p className="text-sm font-semibold text-foreground">Registered Tenants</p>
            <Badge variant="outline" className="text-xs">{s.tenants.length} workspaces</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-xs text-muted-foreground uppercase tracking-wide">
                <tr>
                  <th className="px-5 py-3 text-left">Workspace</th>
                  <th className="px-5 py-3 text-right">Users</th>
                  <th className="px-5 py-3 text-right">Leads</th>
                  <th className="px-5 py-3 text-right">Deals</th>
                  <th className="px-5 py-3 text-left">Created</th>
                  <th className="px-5 py-3 text-left">Last active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {s.tenants.map((tenant: any) => (
                  <tr key={tenant.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0">
                          {tenant.name?.charAt(0)?.toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{tenant.name}</p>
                          <p className="text-xs text-muted-foreground">{tenant.id.slice(-8)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">{tenant._count?.users ?? 0}</td>
                    <td className="px-5 py-3 text-right tabular-nums">{tenant._count?.leads ?? 0}</td>
                    <td className="px-5 py-3 text-right tabular-nums">{tenant._count?.deals ?? 0}</td>
                    <td className="px-5 py-3 text-muted-foreground">{formatDate(tenant.createdAt)}</td>
                    <td className="px-5 py-3 text-muted-foreground">{formatRelativeTime(tenant.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* System health */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <p className="text-sm font-semibold text-foreground">System Health</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { label: 'API',        status: 'operational', color: 'text-green-600 bg-green-50 border-green-200' },
            { label: 'Database',   status: 'operational', color: 'text-green-600 bg-green-50 border-green-200' },
            { label: 'Job Queue',  status: s.redisConnected === false ? 'degraded' : 'operational',
              color: s.redisConnected === false ? 'text-yellow-600 bg-yellow-50 border-yellow-200' : 'text-green-600 bg-green-50 border-green-200' },
          ].map(({ label, status, color }) => (
            <div key={label} className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
              <span className="text-sm font-medium text-foreground">{label}</span>
              <Badge variant="outline" className={`text-xs capitalize ${color}`}>{status}</Badge>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
