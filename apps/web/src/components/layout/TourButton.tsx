'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useTour } from '@/hooks/useTour';
import { type TourPage } from '@/lib/tours';
import { HelpCircle, Sparkles, Users, BarChart2, Zap, Mail, CheckSquare, GitBranch, Settings, Search, FileText } from 'lucide-react';

function pathToPage(pathname: string): TourPage | null {
  if (pathname.startsWith('/dashboard'))  return 'dashboard';
  if (pathname.startsWith('/leads/import')) return null;
  if (pathname.startsWith('/leads'))      return 'leads';
  if (pathname.startsWith('/pipeline'))  return 'pipeline';
  if (pathname.startsWith('/tasks'))     return 'tasks';
  if (pathname.startsWith('/outreach'))  return 'outreach';
  if (pathname.startsWith('/scraper'))   return 'scraper';
  if (pathname.startsWith('/forms'))     return 'forms';
  if (pathname.startsWith('/automation')) return 'automation';
  if (pathname.startsWith('/analytics')) return 'analytics';
  if (pathname.startsWith('/settings'))  return 'settings';
  return null;
}

const PAGE_META: Record<TourPage, { label: string; icon: any; description: string }> = {
  dashboard:  { label: 'Dashboard',      icon: BarChart2,  description: 'Live metrics, charts, activity feed' },
  leads:      { label: 'Leads',          icon: Users,      description: 'Search, filter, add and manage leads' },
  pipeline:   { label: 'Pipeline',       icon: GitBranch,  description: 'Drag-and-drop Kanban board for deals' },
  tasks:      { label: 'Tasks',          icon: CheckSquare, description: 'Task inbox, reminders, and filters' },
  outreach:   { label: 'Outreach',       icon: Mail,       description: 'Templates, sequences, AI writer, bulk send' },
  scraper:    { label: 'Lead Gen',       icon: Search,     description: 'Scrape leads from Google Maps, Justdial, etc.' },
  forms:      { label: 'Forms',          icon: FileText,   description: 'Build embeddable lead capture forms' },
  automation: { label: 'Automation',     icon: Zap,        description: 'Visual workflow builder with triggers and actions' },
  analytics:  { label: 'Analytics',      icon: BarChart2,  description: 'Revenue, funnel, team performance, AI forecast' },
  settings:   { label: 'Settings',       icon: Settings,   description: 'Profile, team, ICP config, integrations' },
};

// ─── Welcome modal (shown once on first ever login) ───────────────────────────

export function WelcomeModal() {
  const [open, setOpen] = useState(false);
  const { startTour, hasSeen, markSeen } = useTour();

  useEffect(() => {
    try {
      const dismissed = localStorage.getItem('bdcrm_welcome_seen');
      if (!dismissed) setOpen(true);
    } catch {}
  }, []);

  function dismiss() {
    localStorage.setItem('bdcrm_welcome_seen', '1');
    setOpen(false);
  }

  async function startDashboardTour() {
    dismiss();
    setTimeout(() => startTour('dashboard'), 300);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && dismiss()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Sparkles className="h-5 w-5 text-primary" />
            Welcome to My-TSL CRM 👋
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          <p className="text-sm text-muted-foreground">
            Your all-in-one sales tool is ready. Here's what you can do:
          </p>

          <div className="grid grid-cols-2 gap-2">
            {(Object.entries(PAGE_META) as [TourPage, typeof PAGE_META[TourPage]][]).map(([, meta]) => {
              const Icon = meta.icon;
              return (
                <div key={meta.label} className="flex items-start gap-2 rounded-lg bg-muted/40 px-3 py-2">
                  <Icon className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-foreground">{meta.label}</p>
                    <p className="text-xs text-muted-foreground">{meta.description}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex gap-3 pt-2">
            <Button className="flex-1" onClick={startDashboardTour}>
              <Sparkles className="h-4 w-4 mr-2" /> Take a tour
            </Button>
            <Button variant="outline" onClick={dismiss} className="flex-1">
              Explore on my own
            </Button>
          </div>
          <p className="text-center text-xs text-muted-foreground">
            You can always replay a tour by clicking the <strong>?</strong> button in the top bar.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Page tour button (shown in header) ───────────────────────────────────────

export function TourButton() {
  const pathname = usePathname();
  const { startTour } = useTour();
  const [showMenu, setShowMenu] = useState(false);

  const currentPage = pathToPage(pathname);

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-muted-foreground hover:text-foreground"
        onClick={() => setShowMenu((p) => !p)}
        title="Help & tours"
      >
        <HelpCircle className="h-4 w-4" />
      </Button>

      {showMenu && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />

          {/* Dropdown */}
          <div className="absolute right-0 top-10 z-50 w-64 rounded-xl border border-border bg-card shadow-lg p-3 space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-2 pb-1">Page tours</p>

            {currentPage && (
              <button
                className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-primary bg-primary/5 hover:bg-primary/10 transition-colors"
                onClick={() => { setShowMenu(false); startTour(currentPage); }}
              >
                <Sparkles className="h-4 w-4" />
                Tour this page
              </button>
            )}

            <div className="border-t border-border my-1" />

            {(Object.entries(PAGE_META) as [TourPage, typeof PAGE_META[TourPage]][]).map(([page, meta]) => {
              const Icon = meta.icon;
              const isCurrent = page === currentPage;
              return (
                <button
                  key={page}
                  className={`w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${isCurrent ? 'text-primary font-medium' : 'text-foreground hover:bg-muted/50'}`}
                  onClick={() => { setShowMenu(false); startTour(page); }}
                >
                  <Icon className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                  <span className="flex-1 text-left">{meta.label}</span>
                  {isCurrent && <span className="text-xs text-primary">current</span>}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
