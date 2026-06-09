'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { cn, formatCurrency } from '@/lib/utils';
import api from '@/lib/api';
import { Sparkles, Loader2, Search, TrendingUp, Users, CheckSquare, Briefcase } from 'lucide-react';

const SUGGESTIONS = [
  'Show hot leads',
  'Deals in proposal stage',
  'Overdue tasks',
  'Won deals this month',
  'Qualified leads in Bangalore',
  "What's my pipeline value?",
];

const STATUS_COLORS: Record<string, string> = {
  new: 'bg-gray-100 text-gray-700', contacted: 'bg-blue-100 text-blue-700',
  qualified: 'bg-yellow-100 text-yellow-700', proposal: 'bg-orange-100 text-orange-700',
  won: 'bg-green-100 text-green-700', lost: 'bg-red-100 text-red-700',
};

export function AiAssistant() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setResult(null);
      setError('');
      setQuery('');
    }
  }, [open]);

  async function handleSearch(q = query) {
    if (!q.trim()) return;
    setQuery(q);
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const { data } = await api.post('/ai/query', { query: q });
      setResult(data);
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Query failed — make sure GEMINI_API_KEY is set');
    } finally {
      setLoading(false);
    }
  }

  function navigateTo(intent: string, item: any) {
    setOpen(false);
    if (intent === 'leads') router.push(`/leads/${item.id}`);
    else if (intent === 'tasks') router.push('/tasks');
    else if (intent === 'deals') router.push('/pipeline');
  }

  return (
    <>
      {/* Trigger button in header */}
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-muted/50 hover:bg-muted text-sm text-muted-foreground transition-colors"
      >
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        <span className="hidden sm:block">Ask AI...</span>
        <kbd className="hidden sm:inline-flex h-5 items-center gap-0.5 rounded border border-border bg-background px-1.5 font-mono text-[10px] text-muted-foreground">
          ⌘K
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl p-0 gap-0 overflow-hidden">
          {/* Search input */}
          <div className="flex items-center gap-3 border-b border-border px-4 py-3">
            {loading ? <Loader2 className="h-4 w-4 text-primary animate-spin flex-shrink-0" /> : <Search className="h-4 w-4 text-muted-foreground flex-shrink-0" />}
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); if (e.key === 'Escape') setOpen(false); }}
              placeholder="Ask anything — 'show hot leads', 'overdue tasks', 'pipeline value'..."
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            {query && (
              <button onClick={() => { setQuery(''); setResult(null); inputRef.current?.focus(); }} className="text-muted-foreground hover:text-foreground text-xs">Clear</button>
            )}
          </div>

          <div className="max-h-[440px] overflow-y-auto">
            {/* Suggestions */}
            {!result && !loading && !error && (
              <div className="p-4 space-y-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Try asking</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => handleSearch(s)}
                      className="text-xs px-3 py-1.5 rounded-full border border-border bg-muted/40 hover:bg-primary/5 hover:border-primary/30 hover:text-primary text-foreground transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground pt-1">Powered by Gemini AI · Press <kbd className="bg-muted rounded px-1 text-[10px]">Enter</kbd> to search</p>
              </div>
            )}

            {/* Error */}
            {error && <p className="px-4 py-6 text-sm text-destructive text-center">{error}</p>}

            {/* Results */}
            {result && (
              <div className="p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  <p className="text-sm font-medium text-foreground">{result.summary}</p>
                  <span className="text-xs text-muted-foreground ml-auto">{result.total} result{result.total !== 1 ? 's' : ''}</span>
                </div>

                {result.total === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">No results found</p>
                )}

                {/* Lead results */}
                {result.intent === 'leads' && result.results.map((lead: any) => (
                  <button key={lead.id} onClick={() => navigateTo('leads', lead)} className="w-full flex items-center gap-3 rounded-lg border border-border hover:bg-muted/40 px-3 py-2.5 text-left transition-colors">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0">
                      {lead.firstName.charAt(0)}{lead.lastName.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{lead.firstName} {lead.lastName}</p>
                      <p className="text-xs text-muted-foreground">{lead.company}{lead.location ? ` · ${lead.location}` : ''}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={cn('text-xs px-2 py-0.5 rounded-full capitalize', STATUS_COLORS[lead.status] ?? '')}>{lead.status}</span>
                      <span className="text-xs font-semibold text-foreground">{lead.score}</span>
                    </div>
                  </button>
                ))}

                {/* Deal results */}
                {result.intent === 'deals' && result.results.map((deal: any) => (
                  <button key={deal.id} onClick={() => navigateTo('deals', deal)} className="w-full flex items-center gap-3 rounded-lg border border-border hover:bg-muted/40 px-3 py-2.5 text-left transition-colors">
                    <Briefcase className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{deal.title}</p>
                      <p className="text-xs text-muted-foreground">{deal.lead?.firstName} {deal.lead?.lastName} · {deal.lead?.company}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Badge variant="outline" className="text-xs capitalize">{deal.stage.replace('_', ' ')}</Badge>
                      <span className="text-sm font-semibold text-foreground">{formatCurrency(Number(deal.value), deal.currency)}</span>
                    </div>
                  </button>
                ))}

                {/* Task results */}
                {result.intent === 'tasks' && result.results.map((task: any) => (
                  <button key={task.id} onClick={() => navigateTo('tasks', task)} className="w-full flex items-center gap-3 rounded-lg border border-border hover:bg-muted/40 px-3 py-2.5 text-left transition-colors">
                    <CheckSquare className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{task.title}</p>
                      <p className="text-xs text-muted-foreground">{task.lead?.firstName} {task.lead?.lastName} · {task.lead?.company}</p>
                    </div>
                    {task.dueDate && <span className={cn('text-xs flex-shrink-0', new Date(task.dueDate) < new Date() ? 'text-red-600 font-medium' : 'text-muted-foreground')}>{new Date(task.dueDate).toLocaleDateString()}</span>}
                  </button>
                ))}

                {/* Dashboard result */}
                {result.intent === 'dashboard' && result.results[0] && (
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: 'Total Leads', value: result.results[0].totalLeads, icon: Users },
                      { label: 'Pipeline Value', value: formatCurrency(result.results[0].pipelineValue, 'INR'), icon: TrendingUp },
                      { label: 'Overdue Tasks', value: result.results[0].overdueTasks, icon: CheckSquare },
                    ].map(({ label, value, icon: Icon }) => (
                      <div key={label} className="rounded-lg border border-border bg-muted/30 p-3 text-center">
                        <Icon className="h-4 w-4 text-muted-foreground mx-auto mb-1" />
                        <p className="text-lg font-bold text-foreground">{value}</p>
                        <p className="text-xs text-muted-foreground">{label}</p>
                      </div>
                    ))}
                  </div>
                )}

                <button onClick={() => { setQuery(''); setResult(null); inputRef.current?.focus(); }} className="text-xs text-muted-foreground hover:text-foreground w-full text-center pt-1">
                  ← New query
                </button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
