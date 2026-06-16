// @ts-nocheck — recharts 2.x has React 19 type incompatibility; suppressed here
'use client';

import { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  LineChart, Line, PieChart, Pie, Cell,
} from 'recharts';
import {
  useConversionFunnel, useSourcePerformance, useTeamPerformance,
  useActivityBreakdown, useRevenueByMonth, useRevenueForecast,
} from '@/hooks/useAnalytics';
import { formatCurrency, cn } from '@/lib/utils';
import { TrendingUp, Users, Activity, Target, Sparkles, BarChart2, Loader2, Star, Plus, Trash2, Flag } from 'lucide-react';
import api from '@/lib/api';
import { useSession } from 'next-auth/react';
import { useGoalsWithActuals, useUpsertGoal, useDeleteGoal, type GoalType } from '@/hooks/useGoals';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#3b82f6', '#ec4899', '#14b8a6', '#f97316', '#8b5cf6'];

const STATUS_LABELS: Record<string, string> = {
  new: 'New', contacted: 'Contacted', qualified: 'Qualified',
  proposal: 'Proposal', won: 'Won', lost: 'Lost',
};

const ROLE_BADGE: Record<string, string> = {
  admin:     'bg-purple-50 text-purple-700 border-purple-200',
  manager:   'bg-blue-50 text-blue-700 border-blue-200',
  sales_rep: 'bg-gray-50 text-gray-600 border-gray-200',
};

function LoadingCard({ h = 48 }: { h?: number }) {
  return <div className={`rounded-xl border border-border bg-card flex items-center justify-center text-sm text-muted-foreground`} style={{ height: h * 4 }}>Loading...</div>;
}

function EmptyCard({ message }: { message: string }) {
  return <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">{message}</div>;
}

// ─── Overview tab ─────────────────────────────────────────────────────────────

function OverviewTab() {
  const { data: revenue = [], isLoading: revLoading } = useRevenueByMonth();
  const { data: funnel = [], isLoading: funnelLoading } = useConversionFunnel();
  const { data: forecast, isLoading: forecastLoading } = useRevenueForecast();

  const totalRevenue = revenue.reduce((s, m) => s + m.revenue, 0);
  const wonLeads = funnel.find((f) => f.status === 'won')?.count ?? 0;
  const totalLeads = funnel[0]?.count ?? 0;
  const winRate = totalLeads > 0 ? Math.round((wonLeads / totalLeads) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* KPI row */}
      <div id="tour-analytics-overview" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Revenue (6mo)', value: formatCurrency(totalRevenue), icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Total Leads', value: totalLeads, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Win Rate', value: `${winRate}%`, icon: Target, color: 'text-purple-600', bg: 'bg-purple-50' },
          { label: 'Deals Won', value: wonLeads, icon: BarChart2, color: 'text-orange-600', bg: 'bg-orange-50' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{label}</p>
              <div className={`h-8 w-8 rounded-lg ${bg} flex items-center justify-center`}>
                <Icon className={`h-4 w-4 ${color}`} />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground">{value}</p>
          </div>
        ))}
      </div>

      {/* Revenue chart */}
      <div className="rounded-xl border border-border bg-card p-5">
        <p className="text-sm font-semibold text-foreground mb-4">Monthly revenue (last 6 months)</p>
        {revLoading ? <div className="h-52 flex items-center justify-center text-sm text-muted-foreground">Loading...</div> :
          revenue.every((m) => m.revenue === 0) ? <EmptyCard message="No closed deals yet" /> : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={revenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
              <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} formatter={(v: any) => [formatCurrency(v), 'Revenue']} />
              <Bar dataKey="revenue" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* AI Forecast */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="h-4 w-4 text-primary" />
          <p className="text-sm font-semibold text-foreground">AI Revenue Forecast — this month</p>
        </div>
        {forecastLoading ? (
          <p className="text-sm text-muted-foreground">Generating forecast...</p>
        ) : !forecast?.forecast ? (
          <p className="text-sm text-muted-foreground">{forecast?.message ?? 'No forecast available'}</p>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Conservative', value: forecast.forecast.low, color: 'text-yellow-600' },
                { label: 'Likely', value: forecast.forecast.likely, color: 'text-green-600' },
                { label: 'Optimistic', value: forecast.forecast.high, color: 'text-blue-600' },
              ].map(({ label, value, color }) => (
                <div key={label} className="rounded-lg bg-muted/30 p-3 text-center space-y-1">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className={`text-xl font-bold ${color}`}>{formatCurrency(value)}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground italic">{forecast.forecast.reasoning}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Funnel tab ───────────────────────────────────────────────────────────────

function FunnelTab() {
  const { data: funnel = [], isLoading } = useConversionFunnel();

  if (isLoading) return <LoadingCard />;
  if (funnel.every((f) => f.count === 0)) return <EmptyCard message="No lead data yet" />;

  const active = funnel.filter((f) => f.count > 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Funnel bars */}
        <div className="rounded-xl border border-border bg-card p-5 space-y-3">
          <p className="text-sm font-semibold text-foreground">Lead pipeline funnel</p>
          {active.map((f, i) => (
            <div key={f.status} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="capitalize text-foreground">{STATUS_LABELS[f.status] ?? f.status}</span>
                <span className="text-muted-foreground font-medium">{f.count} <span className="text-xs text-muted-foreground">({f.pct}%)</span></span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all" style={{ width: `${f.pct}%`, background: COLORS[i % COLORS.length] }} />
              </div>
            </div>
          ))}
        </div>

        {/* Stage-to-stage conversion */}
        <div className="rounded-xl border border-border bg-card p-5 space-y-3">
          <p className="text-sm font-semibold text-foreground">Stage conversion rates</p>
          <div className="space-y-2">
            {active.slice(1).map((f, i) => (
              <div key={f.status} className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2">
                <div className="text-sm">
                  <span className="text-muted-foreground capitalize">{STATUS_LABELS[active[i]?.status ?? ''] ?? active[i]?.status}</span>
                  <span className="text-muted-foreground mx-2">→</span>
                  <span className="text-foreground capitalize">{STATUS_LABELS[f.status] ?? f.status}</span>
                </div>
                <Badge variant="outline" className={cn('text-xs', f.conversionRate >= 50 ? 'text-green-700 border-green-200' : f.conversionRate >= 25 ? 'text-yellow-700 border-yellow-200' : 'text-red-700 border-red-200')}>
                  {f.conversionRate}%
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Sources tab ──────────────────────────────────────────────────────────────

function SourcesTab() {
  const { data: sources = [], isLoading } = useSourcePerformance();

  if (isLoading) return <LoadingCard />;
  if (!sources.length) return <EmptyCard message="No lead source data yet" />;

  const pieData = sources.filter((s) => s.totalLeads > 0).map((s, i) => ({ name: s.source.replace('_', ' '), value: s.totalLeads, fill: COLORS[i % COLORS.length] }));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Pie chart */}
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm font-semibold text-foreground mb-4">Leads by source</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${Math.round(percent * 100)}%`} labelLine={false}>
                {pieData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
              </Pie>
              <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Source performance table */}
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm font-semibold text-foreground mb-4">Source performance</p>
          <div className="space-y-2">
            {sources.map((s, i) => (
              <div key={s.source} className="flex items-center gap-3 rounded-lg bg-muted/20 px-3 py-2">
                <div className="h-2.5 w-2.5 rounded-full flex-shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                <span className="text-sm text-foreground flex-1 capitalize">{s.source.replace('_', ' ')}</span>
                <span className="text-xs text-muted-foreground">{s.totalLeads} leads</span>
                <Badge variant="outline" className={cn('text-xs', s.winRate >= 20 ? 'text-green-700 border-green-200' : 'text-muted-foreground')}>
                  {s.winRate}% win
                </Badge>
                <span className="text-xs font-medium text-foreground">{s.revenue > 0 ? formatCurrency(s.revenue) : '—'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Activity tab ─────────────────────────────────────────────────────────────

function ActivityTab() {
  const { data, isLoading } = useActivityBreakdown();

  if (isLoading) return <LoadingCard />;
  if (!data) return <EmptyCard message="No activity data yet" />;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Activity over time */}
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm font-semibold text-foreground mb-4">Activities — last 30 days</p>
          {data.overTime.every((d) => d.count === 0) ? <EmptyCard message="No activities in last 30 days" /> : (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={data.overTime}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                <Line type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* By type */}
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm font-semibold text-foreground mb-4">By activity type</p>
          {!data.byType.length ? <EmptyCard message="No activities yet" /> : (
            <div className="space-y-2">
              {data.byType.map((t, i) => {
                const max = data.byType[0]?.count ?? 1;
                return (
                  <div key={t.type} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-foreground capitalize">{t.type.replace('_', ' ')}</span>
                      <span className="text-muted-foreground">{t.count}</span>
                    </div>
                    <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${Math.round((t.count / max) * 100)}%`, background: COLORS[i % COLORS.length] }} />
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

// ─── Coach dialog ─────────────────────────────────────────────────────────────

function CoachDialog({ userId, name, onClose }: { userId: string; name: string; onClose: () => void }) {
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/ai/coach/${userId}`)
      .then(({ data }) => setReport(data))
      .catch((err) => {
        const raw = err.response?.data?.error ?? '';
        setError(raw.includes('GEMINI_API_KEY')
          ? 'AI coaching requires a GEMINI_API_KEY on the server.'
          : (raw || 'Failed to generate report'));
      })
      .finally(() => setLoading(false));
  }, [userId]);

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            Sales Coach Report — {name}
          </DialogTitle>
        </DialogHeader>
        {loading ? (
          <div className="flex items-center justify-center py-8 gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Generating coaching report...
          </div>
        ) : error ? (
          <p className="text-sm text-destructive py-4">{error}</p>
        ) : report ? (
          <div className="space-y-4 pt-1">
            {/* Score */}
            <div className="flex items-center gap-3">
              <div className={cn('h-14 w-14 rounded-full flex items-center justify-center text-xl font-bold flex-shrink-0', report.score >= 70 ? 'bg-green-100 text-green-700' : report.score >= 40 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700')}>
                {report.score}
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Week Score</p>
                <div className="flex gap-3 text-xs text-muted-foreground mt-0.5">
                  <span>{report.weekSummary?.activities} activities</span>
                  <span>{report.weekSummary?.tasksCompleted} tasks done</span>
                  <span>{report.weekSummary?.dealsWon} deals won</span>
                </div>
              </div>
            </div>

            {/* Highlights */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-green-700 uppercase tracking-wider">✅ Highlights</p>
              {report.highlights?.map((h: string, i: number) => <p key={i} className="text-sm text-foreground">{h}</p>)}
            </div>

            {/* Improvements */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-orange-700 uppercase tracking-wider">🎯 Areas to improve</p>
              {report.improvements?.map((imp: string, i: number) => <p key={i} className="text-sm text-foreground">{imp}</p>)}
            </div>

            {/* Focus */}
            <div className="rounded-lg bg-primary/5 border border-primary/20 px-3 py-2 space-y-1">
              <p className="text-xs font-semibold text-primary">This week's focus</p>
              <p className="text-sm text-foreground">{report.thisWeekFocus}</p>
            </div>

            {/* Motivational note */}
            <p className="text-xs text-muted-foreground italic text-center">{report.motivationalNote}</p>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

// ─── Team tab ─────────────────────────────────────────────────────────────────

const GOAL_TYPES: { value: GoalType; label: string }[] = [
  { value: 'revenue', label: 'Revenue (₹)' },
  { value: 'leads',   label: 'Leads created' },
  { value: 'deals',   label: 'Deals closed' },
  { value: 'calls',   label: 'Calls logged' },
  { value: 'emails',  label: 'Emails sent' },
  { value: 'tasks',   label: 'Tasks completed' },
];

function GoalProgress({ label, current, target, type }: { label: string; current: number; target: number; type: GoalType }) {
  const pct = target > 0 ? Math.min(Math.round((current / target) * 100), 100) : 0;
  const color = pct >= 100 ? 'bg-green-500' : pct >= 60 ? 'bg-primary' : pct >= 30 ? 'bg-yellow-500' : 'bg-red-400';
  const fmtVal = (v: number) => type === 'revenue' ? formatCurrency(v) : String(v);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium text-foreground">{fmtVal(current)} / {fmtVal(target)}</span>
      </div>
      <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <p className={`text-xs font-medium ${pct >= 100 ? 'text-green-600' : 'text-muted-foreground'}`}>{pct}%{pct >= 100 ? ' ✓' : ''}</p>
    </div>
  );
}

function TeamTab() {
  const { data: session } = useSession();
  const isAdmin = (session?.user as any)?.role !== 'sales_rep';
  const currentPeriod = new Date().toISOString().slice(0, 7);
  const [period, setPeriod]         = useState(currentPeriod);
  const [showGoalDialog, setShowGoalDialog] = useState(false);
  const [goalUserId, setGoalUserId] = useState('');
  const [goalType, setGoalType]     = useState<GoalType>('revenue');
  const [goalTarget, setGoalTarget] = useState('');

  const { data: team = [], isLoading } = useTeamPerformance();
  const { data: goals = [] } = useGoalsWithActuals(period);
  const upsertGoal  = useUpsertGoal();
  const deleteGoal  = useDeleteGoal();
  const [coachUserId, setCoachUserId] = useState<string | null>(null);
  const coachMember = team.find((m) => m.userId === coachUserId);

  // Group goals by userId
  const goalsByUser = goals.reduce<Record<string, typeof goals>>((acc, g) => {
    if (!acc[g.userId]) acc[g.userId] = [];
    acc[g.userId]!.push(g);
    return acc;
  }, {});

  async function handleUpsertGoal(e: React.FormEvent) {
    e.preventDefault();
    if (!goalUserId || !goalTarget) return;
    await upsertGoal.mutateAsync({ userId: goalUserId, type: goalType, targetValue: Number(goalTarget), period });
    setShowGoalDialog(false);
    setGoalTarget('');
  }

  // Build past 6 months options
  const periodOptions = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(); d.setMonth(d.getMonth() - i);
    return d.toISOString().slice(0, 7);
  });

  if (isLoading) return <LoadingCard />;
  if (!team.length) return <EmptyCard message="No team data" />;

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <select
            value={period}
            onChange={e => setPeriod(e.target.value)}
            className="text-sm border border-border rounded-md px-3 py-1.5 bg-background text-foreground"
          >
            {periodOptions.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        {isAdmin && (
          <Button size="sm" variant="outline" onClick={() => setShowGoalDialog(true)}>
            <Flag className="h-3.5 w-3.5 mr-1.5" />Set goal
          </Button>
        )}
      </div>

      {/* Leaderboard */}
      <div className="rounded-xl border border-border bg-card">
        <div className="px-5 py-4 border-b border-border">
          <p className="text-sm font-semibold text-foreground">Team leaderboard — {period}</p>
        </div>
        <div className="divide-y divide-border">
          {team.map((member, i) => {
            const memberGoals = goalsByUser[member.userId] ?? [];
            return (
              <div key={member.userId} className="px-5 py-4 space-y-3">
                <div className="flex items-center gap-4">
                  <span className="text-lg font-bold text-muted-foreground w-6 text-center">
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                  </span>
                  <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary flex-shrink-0">
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{member.name}</p>
                    <Badge variant="outline" className={cn('text-xs capitalize mt-0.5', ROLE_BADGE[member.role] ?? '')}>
                      {member.role.replace('_', ' ')}
                    </Badge>
                  </div>
                  <Button size="sm" variant="outline" className="text-xs h-7 flex-shrink-0" onClick={() => setCoachUserId(member.userId)}>
                    <Sparkles className="h-3 w-3 mr-1" />Coach
                  </Button>
                  <div className="grid grid-cols-4 gap-4 text-center">
                    {[
                      { label: 'Leads',      value: member.leadsAssigned },
                      { label: 'Activities', value: member.activitiesLogged },
                      { label: 'Tasks done', value: member.tasksCompleted },
                      { label: 'Revenue',    value: member.revenue > 0 ? formatCurrency(member.revenue) : '—' },
                    ].map(({ label, value }) => (
                      <div key={label}>
                        <p className="text-xs text-muted-foreground">{label}</p>
                        <p className="text-sm font-semibold text-foreground">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Goal progress bars */}
                {memberGoals.length > 0 && (
                  <div className="ml-11 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3">
                    {memberGoals.map(g => (
                      <div key={g.id} className="group relative">
                        <GoalProgress
                          label={GOAL_TYPES.find(t => t.value === g.type)?.label ?? g.type}
                          current={g.currentValue ?? 0}
                          target={Number(g.targetValue)}
                          type={g.type as GoalType}
                        />
                        {isAdmin && (
                          <button
                            onClick={() => deleteGoal.mutate(g.id)}
                            className="absolute top-0 right-0 hidden group-hover:block text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {coachUserId && coachMember && (
        <CoachDialog userId={coachUserId} name={coachMember.name} onClose={() => setCoachUserId(null)} />
      )}

      {/* Bar chart — revenue by rep */}
      {team.some((m) => m.revenue > 0) && (
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm font-semibold text-foreground mb-4">Revenue by rep</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={team} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={80} />
              <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} formatter={(v: any) => [formatCurrency(v), 'Revenue']} />
              <Bar dataKey="revenue" fill="#6366f1" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Set goal dialog */}
      <Dialog open={showGoalDialog} onOpenChange={o => !o && setShowGoalDialog(false)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Set Goal</DialogTitle></DialogHeader>
          <form onSubmit={handleUpsertGoal} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label>Rep</Label>
              <Select value={goalUserId} onValueChange={setGoalUserId}>
                <SelectTrigger><SelectValue placeholder="Select rep" /></SelectTrigger>
                <SelectContent>
                  {team.map(m => <SelectItem key={m.userId} value={m.userId}>{m.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Goal type</Label>
                <Select value={goalType} onValueChange={v => setGoalType(v as GoalType)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {GOAL_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Period</Label>
                <Input type="month" value={period} onChange={e => setPeriod(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Target value *</Label>
              <Input type="number" min="0" value={goalTarget} onChange={e => setGoalTarget(e.target.value)} placeholder={goalType === 'revenue' ? 'e.g. 500000' : 'e.g. 20'} required />
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <Button type="button" variant="outline" onClick={() => setShowGoalDialog(false)}>Cancel</Button>
              <Button type="submit" disabled={upsertGoal.isPending || !goalUserId || !goalTarget}>
                {upsertGoal.isPending ? 'Saving…' : 'Set goal'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AnalyticsPage() {
  const [visited, setVisited] = useState(() => new Set(['overview']));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
        <p className="text-sm text-muted-foreground">Revenue, conversion, team performance, and AI forecasting.</p>
      </div>

      <Tabs defaultValue="overview" onValueChange={(v) => setVisited((p) => new Set([...p, v]))}>
        <TabsList id="tour-analytics-tabs" className="flex-wrap">
          <TabsTrigger value="overview"><TrendingUp className="h-4 w-4 mr-1.5" />Overview</TabsTrigger>
          <TabsTrigger value="funnel"><Target className="h-4 w-4 mr-1.5" />Funnel</TabsTrigger>
          <TabsTrigger value="sources"><BarChart2 className="h-4 w-4 mr-1.5" />Sources</TabsTrigger>
          <TabsTrigger value="activity"><Activity className="h-4 w-4 mr-1.5" />Activity</TabsTrigger>
          <TabsTrigger value="team"><Users className="h-4 w-4 mr-1.5" />Team</TabsTrigger>
        </TabsList>
        <TabsContent value="overview"  className="mt-5">{visited.has('overview')  && <OverviewTab />}</TabsContent>
        <TabsContent value="funnel"    className="mt-5">{visited.has('funnel')    && <FunnelTab />}</TabsContent>
        <TabsContent value="sources"   className="mt-5">{visited.has('sources')   && <SourcesTab />}</TabsContent>
        <TabsContent value="activity"  className="mt-5">{visited.has('activity')  && <ActivityTab />}</TabsContent>
        <TabsContent value="team"      className="mt-5">{visited.has('team')      && <TeamTab />}</TabsContent>
      </Tabs>
    </div>
  );
}
