'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCompanies, type Company } from '@/hooks/useCompanies';
import { cn } from '@/lib/utils';
import { Building2, Globe, MapPin, Users, Search, ChevronLeft, ChevronRight, Code2, TrendingUp } from 'lucide-react';

function TechBadge({ tech }: { tech: string }) {
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs bg-muted text-muted-foreground border border-border">
      {tech}
    </span>
  );
}

function CompanyRow({ company }: { company: Company }) {
  const router = useRouter();
  return (
    <div
      className="flex items-center gap-4 px-5 py-4 hover:bg-muted/30 transition-colors cursor-pointer"
      onClick={() => router.push(`/companies/${company.id}`)}
    >
      {/* Avatar */}
      <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-sm flex-shrink-0">
        {company.name.slice(0, 2).toUpperCase()}
      </div>

      {/* Name + domain */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground">{company.name}</p>
        {company.domain && (
          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
            <Globe className="h-3 w-3" />{company.domain}
          </p>
        )}
      </div>

      {/* Industry */}
      <div className="w-36 hidden md:block">
        {company.industry ? (
          <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border">{company.industry}</span>
        ) : <span className="text-xs text-muted-foreground">—</span>}
      </div>

      {/* Location */}
      <div className="w-36 hidden lg:flex items-center gap-1 text-xs text-muted-foreground">
        {company.location ? <><MapPin className="h-3 w-3 flex-shrink-0" />{company.location}</> : '—'}
      </div>

      {/* Size */}
      <div className="w-24 hidden lg:block text-xs text-muted-foreground">
        {company.size ?? '—'}
      </div>

      {/* Tech stack */}
      <div className="w-40 hidden xl:flex flex-wrap gap-1">
        {company.techStack.slice(0, 3).map((t) => <TechBadge key={t} tech={t} />)}
        {company.techStack.length > 3 && <span className="text-xs text-muted-foreground">+{company.techStack.length - 3}</span>}
        {company.techStack.length === 0 && <span className="text-xs text-muted-foreground">—</span>}
      </div>

      {/* Lead count */}
      <div className="w-20 flex items-center gap-1.5 text-sm text-muted-foreground flex-shrink-0">
        <Users className="h-3.5 w-3.5" />
        <span className={cn('font-medium', company.leadCount > 0 && 'text-primary')}>{company.leadCount}</span>
        <span className="text-xs">lead{company.leadCount !== 1 ? 's' : ''}</span>
      </div>
    </div>
  );
}

export default function CompaniesPage() {
  const [search, setSearch] = useState('');
  const [industry, setIndustry] = useState('');
  const [page, setPage] = useState(1);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const { data, isLoading } = useCompanies({
    search: debouncedSearch || undefined,
    industry: industry || undefined,
    page,
    limit: 25,
  });

  const companies = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  function handleSearch(v: string) {
    setSearch(v);
    clearTimeout((handleSearch as any)._t);
    (handleSearch as any)._t = setTimeout(() => { setDebouncedSearch(v); setPage(1); }, 300);
  }

  const industries = Array.from(new Set(companies.map((c) => c.industry).filter(Boolean))) as string[];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Companies</h1>
          <p className="text-sm text-muted-foreground">{total} compan{total !== 1 ? 'ies' : 'y'} from lead enrichment</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search companies…"
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        {industries.length > 0 && (
          <select
            value={industry}
            onChange={(e) => { setIndustry(e.target.value); setPage(1); }}
            className="rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">All industries</option>
            {industries.map((i) => <option key={i} value={i}>{i}</option>)}
          </select>
        )}
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {/* Header row */}
        <div className="flex items-center gap-4 px-5 py-2.5 bg-muted/40 border-b border-border text-xs font-medium text-muted-foreground uppercase tracking-wide">
          <div className="w-9 flex-shrink-0" />
          <div className="flex-1">Company</div>
          <div className="w-36 hidden md:block">Industry</div>
          <div className="w-36 hidden lg:block">Location</div>
          <div className="w-24 hidden lg:block">Size</div>
          <div className="w-40 hidden xl:block">Tech Stack</div>
          <div className="w-20 flex-shrink-0">Leads</div>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-sm text-muted-foreground">Loading companies…</div>
        ) : companies.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Building2 className="h-10 w-10 text-muted-foreground mx-auto opacity-30" />
            <p className="text-sm text-muted-foreground">No companies found. Run AI enrichment on leads to populate this list.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {companies.map((c) => <CompanyRow key={c.id} company={c} />)}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Page {page} of {totalPages} · {total} total</span>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-sm hover:bg-muted/50 disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-sm hover:bg-muted/50 disabled:opacity-50"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
