'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Users, Kanban, CheckSquare, BarChart2, Settings,
  Zap, Mail, Search, FileText, Receipt, PenLine, Home,
  ChevronDown, Database, ListChecks, UserCog, Building2, UserCircle2, Shield, Sparkles, Users2,
  Wrench, MessageSquare, ShieldCheck, ClipboardList, UserCheck, CalendarDays, DollarSign, Newspaper,
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { useTenant } from '@/hooks/useSettings';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/leads', label: 'Leads', icon: Users },
  { href: '/companies', label: 'Companies', icon: Building2 },
  { href: '/contacts', label: 'Contacts', icon: UserCircle2 },
  { href: '/pipeline', label: 'Pipeline', icon: Kanban },
  { href: '/tasks', label: 'Tasks', icon: CheckSquare },
  { href: '/scraper', label: 'Lead Gen', icon: Search },
  { href: '/forms', label: 'Forms', icon: FileText },
  { href: '/blogs', label: 'Blogs', icon: Newspaper },
  { href: '/outreach', label: 'Outreach', icon: Mail },
  { href: '/quotes', label: 'Quotes', icon: Receipt },
  { href: '/signatures', label: 'Signatures', icon: PenLine },
  { href: '/automation', label: 'Automation', icon: Zap },
  { href: '/analytics', label: 'Analytics', icon: BarChart2 },
  { href: '/team', label: 'Team', icon: Users2 },
  { href: '/api-costs', label: 'API Costs', icon: DollarSign },
];

const propertiesSubItems = [
  { href: '/properties', label: 'Listings', icon: Building2 },
  { href: '/properties/maintenance', label: 'Maintenance', icon: Wrench },
  { href: '/properties/complaints', label: 'Complaints', icon: MessageSquare },
  { href: '/properties/compliance', label: 'Compliance', icon: ShieldCheck },
];

const attendanceSubItems = [
  { href: '/attendance', label: 'Overview', icon: ClipboardList },
  { href: '/attendance/my', label: 'My Attendance', icon: UserCheck },
  { href: '/attendance/leaves', label: 'Leave Management', icon: CalendarDays },
];

const epcSubItems = [
  { href: '/epc', label: 'Dashboard', icon: Home },
  { href: '/epc/records', label: 'Records', icon: Database },
  { href: '/epc/tasks', label: 'Tasks', icon: ListChecks },
  { href: '/epc/users', label: 'Users', icon: UserCog },
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: tenant } = useTenant();
  const isEpcActive = pathname.startsWith('/epc');
  const isLeadIntelActive = pathname.startsWith('/lead-intelligence');
  const isPropertiesActive = pathname.startsWith('/properties');
  const isAttendanceActive = pathname.startsWith('/attendance');
  const [epcOpen, setEpcOpen] = useState(isEpcActive);
  const [propertiesOpen, setPropertiesOpen] = useState(isPropertiesActive);
  const [attendanceOpen, setAttendanceOpen] = useState(isAttendanceActive);

  return (
    <aside className="w-60 flex-shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col">
      <div className="h-14 flex items-center px-5 border-b border-sidebar-border">
        {tenant?.logoUrl ? (
          <img src={tenant.logoUrl} alt={tenant.name} className="h-7 max-w-[140px] object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
        ) : (
          <span className="text-lg font-bold text-sidebar-foreground tracking-tight">{tenant?.name ?? 'My-TSL CRM'}</span>
        )}
      </div>

      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/');
          return (
            <Link
              key={href}
              href={href}
              id={href === '/leads' ? 'tour-sidebar-leads' : undefined}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                active
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
              )}
            >
              <Icon className="h-4 w-4 flex-shrink-0" />
              {label}
            </Link>
          );
        })}

        {/* Attendance group with sub-menu */}
        <div>
          <button
            onClick={() => setAttendanceOpen((v) => !v)}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
              isAttendanceActive
                ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
            )}
          >
            <ClipboardList className="h-4 w-4 flex-shrink-0" />
            <span className="flex-1 text-left">Attendance</span>
            <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', attendanceOpen && 'rotate-180')} />
          </button>

          {attendanceOpen && (
            <div className="mt-0.5 ml-3 pl-3 border-l border-sidebar-border space-y-0.5">
              {attendanceSubItems.map(({ href, label, icon: Icon }) => {
                const active = href === '/attendance' ? pathname === '/attendance' : pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      'flex items-center gap-3 px-3 py-1.5 rounded-md text-sm transition-colors',
                      active
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                        : 'text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 flex-shrink-0" />
                    {label}
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Properties group with sub-menu */}
        <div>
          <button
            onClick={() => setPropertiesOpen((v) => !v)}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
              isPropertiesActive
                ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
            )}
          >
            <Building2 className="h-4 w-4 flex-shrink-0" />
            <span className="flex-1 text-left">Properties</span>
            <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', propertiesOpen && 'rotate-180')} />
          </button>

          {propertiesOpen && (
            <div className="mt-0.5 ml-3 pl-3 border-l border-sidebar-border space-y-0.5">
              {propertiesSubItems.map(({ href, label, icon: Icon }) => {
                const active = href === '/properties' ? pathname === '/properties' : pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      'flex items-center gap-3 px-3 py-1.5 rounded-md text-sm transition-colors',
                      active
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                        : 'text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 flex-shrink-0" />
                    {label}
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* EPC group with sub-menu */}
        <div>
          <button
            onClick={() => setEpcOpen((v) => !v)}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
              isEpcActive
                ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
            )}
          >
            <Home className="h-4 w-4 flex-shrink-0" />
            <span className="flex-1 text-left">EPC</span>
            <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', epcOpen && 'rotate-180')} />
          </button>

          {epcOpen && (
            <div className="mt-0.5 ml-3 pl-3 border-l border-sidebar-border space-y-0.5">
              {epcSubItems.map(({ href, label, icon: Icon }) => {
                const active = href === '/epc' ? pathname === '/epc' : pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      'flex items-center gap-3 px-3 py-1.5 rounded-md text-sm transition-colors',
                      active
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                        : 'text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 flex-shrink-0" />
                    {label}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
        {/* Lead Intelligence */}
        <Link
          href={'/lead-intelligence' as any}
          className={cn(
            'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
            isLeadIntelActive
              ? 'bg-sidebar-accent text-sidebar-accent-foreground'
              : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
          )}
        >
          <Sparkles className="h-4 w-4 flex-shrink-0" />
          Lead Intelligence
        </Link>
      </nav>

      <div className="p-3 border-t border-sidebar-border space-y-0.5">
        <Link
          href="/admin"
          className={cn(
            'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
            pathname.startsWith('/admin')
              ? 'bg-sidebar-accent text-sidebar-accent-foreground'
              : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
          )}
        >
          <Shield className="h-4 w-4 flex-shrink-0" />
          Admin
        </Link>
        <Link
          href="/settings"
          className={cn(
            'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
            pathname.startsWith('/settings')
              ? 'bg-sidebar-accent text-sidebar-accent-foreground'
              : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
          )}
        >
          <Settings className="h-4 w-4 flex-shrink-0" />
          Settings
        </Link>
      </div>
    </aside>
  );
}
