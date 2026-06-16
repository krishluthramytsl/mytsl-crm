// @ts-nocheck — recharts 2.x has React 19 type incompatibility; suppressed here
'use client';

import Link from 'next/link';
import { useDashboard } from '@/hooks/useDashboard';
import { formatCurrency, formatRelativeTime } from '@/lib/utils';
import { Users, TrendingUp, CheckSquare, UserPlus } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid,
} from 'recharts';

const stageColors: Record<string, string> = {
  discovery:   '#6366f1',
  proposal:    '#f59e0b',
  negotiation: '#3b82f6',
  closed_won:  '#22c55e',
  closed_lost: '#ef4444',
};

export default function DashboardPage() {
  const { data, isLoading } = useDashboard();

  const stats = [
    {
      label: 'Total Leads',
      value: isLoading ? '—' : data?.totalLeads ?? 0,
      sub: isLoading ? '' : `${data?.totalLeadsChange >= 0 ? '+' : ''}${data?.totalLeadsChange ?? 0} vs last week`,
      icon: Users,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      href: '/leads',
    },
    {
      label: 'Pipeline Value',
      value: isLoading ? '—' : formatCurrency(data?.pipelineValue ?? 0),
      sub: 'Active deals',
      icon: TrendingUp,
      color: 'text-green-600',
      bg: 'bg-green-50',
      href: '/pipeline',
    },
    {
      label: 'Tasks Due Today',
      value: isLoading ? '—' : data?.tasksDueToday ?? 0,
      sub: 'Needs attention',
      icon: CheckSquare,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
      href: '/tasks',
    },
    {
      label: 'Added This Week',
      value: isLoading ? '—' : data?.leadsAddedThisWeek ?? 0,
      sub: 'New leads',
      icon: UserPlus,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
      href: '/leads',
    },
  ];

  const pipelineData = (data?.pipelineByStage ?? []).map((s: any) => ({
    stage: s.stage.replace('_', ' '),
    value: Number(s.value),
    count: s.count,
    fill: stageColors[s.stage] ?? '#6366f1',
  }));

  const leadsOverTime = data?.leadsOverTime ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Welcome back — here's what's happening today.</p>
      </div>

      {/* Stats cards */}
      <div id="tour-stats" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, sub, icon: Icon, color, bg, href }: any) => {
          const inner = (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">{label}</p>
                <div className={`h-8 w-8 rounded-lg ${bg} flex items-center justify-center`}>
                  <Icon className={`h-4 w-4 ${color}`} />
                </div>
              </div>
              <p className="text-2xl font-bold text-foreground">{value}</p>
              <p className="text-xs text-muted-foreground">{sub}</p>
            </>
          );
          return href ? (
            <Link key={label} href={href} className="rounded-xl border border-border bg-card p-5 space-y-3 block hover:bg-muted/30 transition-colors">
              {inner}
            </Link>
          ) : (
            <div key={label} className="rounded-xl border border-border bg-card p-5 space-y-3">
              {inner}
            </div>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Leads over time */}
        <div id="tour-revenue-chart" className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm font-semibold text-foreground mb-4">Leads over last 30 days</p>
          {isLoading ? (
            <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">Loading...</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={leadsOverTime}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
                  formatter={(v: any) => [v, 'Leads']}
                />
                <Line type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Pipeline by stage */}
        <div id="tour-pipeline-chart" className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm font-semibold text-foreground mb-4">Pipeline by stage</p>
          {isLoading ? (
            <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">Loading...</div>
          ) : pipelineData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">No deals yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={pipelineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
                  formatter={(v: any) => [formatCurrency(v), 'Value']}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} fill="#6366f1" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Recent activities */}
        <div id="tour-activity-feed" className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm font-semibold text-foreground mb-4">Recent activity</p>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : (data?.recentActivities ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No recent activity</p>
          ) : (
            <div className="space-y-3">
              {(data?.recentActivities ?? []).slice(0, 6).map((a: any) => (
                <div key={a.id} className="flex items-start gap-3">
                  <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary flex-shrink-0">
                    {a.user?.name?.charAt(0) ?? '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground truncate">{a.subject}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.lead?.firstName} {a.lead?.lastName}
                      {a.lead?.company ? ` · ${a.lead.company}` : ''} · {formatRelativeTime(a.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top sources */}
        <div id="tour-top-sources" className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm font-semibold text-foreground mb-4">Top lead sources</p>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : (data?.topSources ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No data yet</p>
          ) : (
            <div className="space-y-3">
              {(data?.topSources ?? []).map((s: any) => {
                const max = Math.max(...(data?.topSources ?? []).map((x: any) => x.count));
                const pct = max > 0 ? Math.round((s.count / max) * 100) : 0;
                return (
                  <div key={s.source} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="capitalize text-foreground">{s.source.replace('_', ' ')}</span>
                      <span className="text-muted-foreground">{s.count}</span>
                    </div>
                    <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
