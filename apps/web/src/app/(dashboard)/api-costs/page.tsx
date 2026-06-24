'use client';

import { useState, useEffect, useCallback } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Loader2, RefreshCw, AlertTriangle, TrendingUp, DollarSign, Activity, Zap } from 'lucide-react';
import api from '@/lib/api';
import { cn } from '@/lib/utils';

interface ServiceSummary {
  service: string;
  totalUsd: number;
  requestCount: number;
  callCount: number;
}

interface MonthBucket {
  month: string;
  totalUsd: number;
  byService: Record<string, number>;
}

interface Summary {
  totalUsd: number;
  totalCalls: number;
  byService: ServiceSummary[];
  monthly: MonthBucket[];
}

interface CostLog {
  id: string;
  service: string;
  endpoint: string;
  requestCount: number;
  estimatedCostUsd: string;
  metadata: any;
  createdAt: string;
}

const SERVICE_COLORS: Record<string, string> = {
  google_places: 'bg-blue-100 text-blue-800 border-blue-200',
  google_maps:   'bg-green-100 text-green-800 border-green-200',
  gemini:        'bg-purple-100 text-purple-800 border-purple-200',
  anthropic:     'bg-orange-100 text-orange-800 border-orange-200',
  sendgrid:      'bg-yellow-100 text-yellow-800 border-yellow-200',
};

const SERVICE_LABELS: Record<string, string> = {
  google_places: 'Google Places',
  google_maps:   'Google Maps',
  gemini:        'Gemini AI',
  anthropic:     'Claude AI',
  sendgrid:      'SendGrid',
};

function usd(val: number | string) {
  const n = Number(val);
  if (n === 0) return '$0.00';
  if (n < 0.001) return `$${n.toFixed(6)}`;
  return `$${n.toFixed(4)}`;
}

function StatCard({ label, value, sub, icon: Icon, accent }: { label: string; value: string; sub?: string; icon: any; accent?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{label}</span>
        <div className={cn('h-8 w-8 rounded-lg flex items-center justify-center', accent ?? 'bg-primary/10')}>
          <Icon className={cn('h-4 w-4', accent ? 'text-white' : 'text-primary')} />
        </div>
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </div>
  );
}

export default function ApiCostsPage() {
  const [summary, setSummary]   = useState<Summary | null>(null);
  const [logs, setLogs]         = useState<CostLog[]>([]);
  const [total, setTotal]       = useState(0);
  const [page, setPage]         = useState(1);
  const [loading, setLoading]   = useState(true);
  const [logLoading, setLogLoading] = useState(false);
  const [filterService, setFilterService] = useState('');
  const [months, setMonths]     = useState('3');

  const loadSummary = useCallback(async () => {
    try {
      const { data } = await api.get('/billing/api-costs/summary', { params: { months } });
      setSummary(data);
    } catch { /* ignore */ }
  }, [months]);

  const loadLogs = useCallback(async (pg = 1) => {
    setLogLoading(true);
    try {
      const params: any = { page: pg, limit: 50 };
      if (filterService) params.service = filterService;
      const { data } = await api.get('/billing/api-costs', { params });
      setLogs(data.logs);
      setTotal(data.total);
      setPage(pg);
    } catch { /* ignore */ } finally { setLogLoading(false); }
  }, [filterService]);

  useEffect(() => {
    setLoading(true);
    Promise.all([loadSummary(), loadLogs(1)]).finally(() => setLoading(false));
  }, [loadSummary, loadLogs]);

  const totalGbp = summary ? (summary.totalUsd * 0.79).toFixed(2) : '0.00';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">API Cost Monitor</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Track every call to paid external APIs and their estimated cost</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={months}
            onChange={e => setMonths(e.target.value)}
            className="text-sm border border-border rounded-lg px-3 py-1.5 bg-background text-foreground"
          >
            <option value="1">Last 1 month</option>
            <option value="3">Last 3 months</option>
            <option value="6">Last 6 months</option>
            <option value="12">Last 12 months</option>
          </select>
          <Button variant="outline" size="sm" onClick={() => { loadSummary(); loadLogs(1); }}>
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />Refresh
          </Button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Estimated Cost"
          value={`£${totalGbp}`}
          sub={`${usd(summary?.totalUsd ?? 0)} USD`}
          icon={DollarSign}
          accent="bg-red-500"
        />
        <StatCard
          label="Total API Calls"
          value={(summary?.totalCalls ?? 0).toLocaleString()}
          sub={`across ${summary?.byService.length ?? 0} services`}
          icon={Activity}
        />
        <StatCard
          label="Biggest Spend"
          value={summary?.byService[0] ? (SERVICE_LABELS[summary.byService[0].service] ?? summary.byService[0].service) : '—'}
          sub={summary?.byService[0] ? usd(summary.byService[0].totalUsd) : ''}
          icon={TrendingUp}
        />
        <StatCard
          label="AI Calls"
          value={(summary?.byService.filter(s => s.service === 'gemini' || s.service === 'anthropic').reduce((a, b) => a + b.callCount, 0) ?? 0).toLocaleString()}
          sub="Gemini + Claude"
          icon={Zap}
        />
      </div>

      {/* By-service breakdown */}
      {summary && summary.byService.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h2 className="font-semibold text-foreground">Cost by Service</h2>
          <div className="space-y-3">
            {summary.byService.map(s => {
              const pct = summary.totalUsd > 0 ? (s.totalUsd / summary.totalUsd) * 100 : 0;
              return (
                <div key={s.service}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={cn('text-xs', SERVICE_COLORS[s.service])}>
                        {SERVICE_LABELS[s.service] ?? s.service}
                      </Badge>
                      <span className="text-muted-foreground">{s.callCount.toLocaleString()} calls · {s.requestCount.toLocaleString()} requests</span>
                    </div>
                    <span className="font-semibold text-foreground">{usd(s.totalUsd)}</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all"
                      style={{ width: `${Math.max(pct, 1)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Monthly chart (simple table) */}
      {summary && summary.monthly.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h2 className="font-semibold text-foreground">Monthly Breakdown</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground uppercase tracking-wide">
                  <th className="pb-2 text-left">Month</th>
                  {Object.keys(summary.monthly[0]?.byService ?? {}).map(svc => (
                    <th key={svc} className="pb-2 text-right">{SERVICE_LABELS[svc] ?? svc}</th>
                  ))}
                  <th className="pb-2 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {summary.monthly.map(m => (
                  <tr key={m.month}>
                    <td className="py-2 font-medium text-foreground">{m.month}</td>
                    {Object.keys(summary.monthly[0]?.byService ?? {}).map(svc => (
                      <td key={svc} className="py-2 text-right text-muted-foreground">{usd(m.byService[svc] ?? 0)}</td>
                    ))}
                    <td className="py-2 text-right font-semibold text-foreground">{usd(m.totalUsd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Warning banner if high spend */}
      {summary && summary.totalUsd > 50 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-900">High API spend detected</p>
            <p className="text-sm text-amber-800 mt-0.5">
              You've spent {usd(summary.totalUsd)} in the last {months} months. Set a daily quota cap in Google Cloud Console to prevent unexpected bills.
              Rate limits are already enforced (10 paid API calls/hr per tenant).
            </p>
          </div>
        </div>
      )}

      {/* Log table */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-semibold text-foreground">Detailed Log</h2>
          <select
            value={filterService}
            onChange={e => { setFilterService(e.target.value); loadLogs(1); }}
            className="text-sm border border-border rounded-lg px-3 py-1.5 bg-background text-foreground"
          >
            <option value="">All services</option>
            {Object.entries(SERVICE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>

        {logLoading && (
          <div className="flex justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        )}

        {!logLoading && logs.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">
            No API calls logged yet. Costs are tracked automatically whenever Google Places, Gemini AI, or SendGrid APIs are called.
          </p>
        )}

        {!logLoading && logs.length > 0 && (
          <>
            <div className="overflow-x-auto -mx-5 px-5">
              <table className="w-full text-sm min-w-[600px]">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground uppercase tracking-wide">
                    <th className="pb-2 text-left">Service</th>
                    <th className="pb-2 text-left">Endpoint</th>
                    <th className="pb-2 text-right">Requests</th>
                    <th className="pb-2 text-right">Est. Cost</th>
                    <th className="pb-2 text-left">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {logs.map(log => (
                    <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-2.5 pr-4">
                        <Badge variant="outline" className={cn('text-xs', SERVICE_COLORS[log.service])}>
                          {SERVICE_LABELS[log.service] ?? log.service}
                        </Badge>
                      </td>
                      <td className="py-2.5 pr-4 text-muted-foreground font-mono text-xs">{log.endpoint}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums">{log.requestCount}</td>
                      <td className={cn('py-2.5 pr-4 text-right font-semibold tabular-nums', Number(log.estimatedCostUsd) > 0.1 ? 'text-red-600' : 'text-foreground')}>
                        {usd(log.estimatedCostUsd)}
                      </td>
                      <td className="py-2.5 text-xs text-muted-foreground">
                        {new Date(log.createdAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between text-sm pt-2">
              <span className="text-muted-foreground">{total} total entries</span>
              <div className="flex gap-1">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => loadLogs(page - 1)}>Prev</Button>
                <Button variant="outline" size="sm" disabled={page * 50 >= total} onClick={() => loadLogs(page + 1)}>Next</Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
