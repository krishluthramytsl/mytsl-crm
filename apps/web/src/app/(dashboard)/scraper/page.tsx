'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { MapPin, Globe, Mail, Loader2, CheckCircle2, AlertCircle, Search, Store, UserPlus, ExternalLink, Trash2, Download, RefreshCw } from 'lucide-react';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { useCreateLead } from '@/hooks/useLeads';
import { useRouter } from 'next/navigation';

// ─── Web Finder types ─────────────────────────────────────────────────────────
interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  domain: string;
}

interface StagingResult {
  id: string;
  sessionId: string;
  topic: string;
  sourceUrl: string;
  domain: string;
  companyName: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  description: string | null;
  linkedIn: string | null;
  status: 'scraped' | 'imported' | 'failed';
  importedLeadId: string | null;
  createdAt: string;
}

type JobStatus = 'idle' | 'running' | 'completed' | 'failed';

interface Job {
  jobId: string;
  status: JobStatus;
  totalFound?: number;
  imported?: number;
  error?: string;
}

// ─── Web Finder component ─────────────────────────────────────────────────────
function WebFinderTab() {
  const router = useRouter();

  // Step 1 — search
  const [topic, setTopic]                 = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching]         = useState(false);
  const [searchError, setSearchError]     = useState('');
  const [searched, setSearched]           = useState(false);

  // Manual URL paste mode
  const [manualUrls, setManualUrls]       = useState('');
  const [showManual, setShowManual]       = useState(false);

  // Step 2 — select + scrape
  const [selectedUrls, setSelectedUrls] = useState<Set<string>>(new Set());
  const [scraping, setScraping]         = useState(false);

  // Step 3 — staging results
  const [staging, setStaging]           = useState<StagingResult[]>([]);
  const [loadingStaging, setLoadingStaging] = useState(false);
  const [selectedIds, setSelectedIds]   = useState<Set<string>>(new Set());
  const [importing, setImporting]       = useState(false);

  const loadStaging = useCallback(async () => {
    setLoadingStaging(true);
    try {
      const { data } = await api.get('/scraper/web/results');
      setStaging(data.results);
    } catch { /* ignore */ } finally { setLoadingStaging(false); }
  }, []);

  useEffect(() => { loadStaging(); }, [loadStaging]);

  async function doSearch() {
    if (!topic.trim()) return;
    setSearching(true);
    setSearchError('');
    setSearchResults([]);
    setSelectedUrls(new Set());
    setSearched(false);
    try {
      const { data } = await api.post('/scraper/web/search', { query: topic, maxResults: 15 });
      setSearchResults(data.results ?? []);
      setSearched(true);
      if ((data.results ?? []).length === 0) {
        setShowManual(true); // auto-open manual paste if no results
      }
    } catch (err: any) {
      setSearchError(err.response?.data?.error ?? 'Search failed');
      setSearched(true);
      setShowManual(true);
    } finally { setSearching(false); }
  }

  function addManualUrls() {
    const urls = manualUrls
      .split(/[\n,\s]+/)
      .map(u => u.trim())
      .filter(u => u.startsWith('http'));
    const fakeResults: SearchResult[] = urls.map(u => ({
      url: u,
      title: new URL(u).hostname.replace(/^www\./, ''),
      snippet: 'Manually added URL',
      domain: new URL(u).hostname.replace(/^www\./, ''),
    }));
    setSearchResults(prev => {
      const existing = new Set(prev.map(r => r.url));
      return [...prev, ...fakeResults.filter(r => !existing.has(r.url))];
    });
    setManualUrls('');
    setShowManual(false);
  }

  function toggleUrl(url: string) {
    setSelectedUrls(prev => {
      const next = new Set(prev);
      next.has(url) ? next.delete(url) : next.add(url);
      return next;
    });
  }

  function toggleAllUrls() {
    if (selectedUrls.size === searchResults.length) {
      setSelectedUrls(new Set());
    } else {
      setSelectedUrls(new Set(searchResults.map(r => r.url)));
    }
  }

  async function doScrape() {
    if (selectedUrls.size === 0) return;
    setScraping(true);
    const sid = `sess_${Date.now()}`;
    setSessionId(sid);
    try {
      const { data } = await api.post('/scraper/web/scrape', {
        sessionId: sid,
        topic,
        urls: [...selectedUrls],
      });
      setStaging(prev => [...(data.results ?? []), ...prev]);
    } catch (err: any) {
      alert(err.response?.data?.error ?? 'Scrape failed');
    } finally { setScraping(false); }
  }

  function toggleStagingId(id: string) {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleAllStaging() {
    const importable = staging.filter(r => r.status === 'scraped' && !r.importedLeadId);
    if (selectedIds.size === importable.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(importable.map(r => r.id)));
    }
  }

  async function doImport() {
    if (selectedIds.size === 0) return;
    setImporting(true);
    try {
      const { data } = await api.post('/scraper/web/import', { ids: [...selectedIds] });
      setSelectedIds(new Set());
      await loadStaging();
      alert(`${data.count} lead(s) imported successfully!`);
    } catch (err: any) {
      alert(err.response?.data?.error ?? 'Import failed');
    } finally { setImporting(false); }
  }

  async function deleteResult(id: string) {
    try {
      await api.delete(`/scraper/web/${id}`);
      setStaging(prev => prev.filter(r => r.id !== id));
      setSelectedIds(prev => { const next = new Set(prev); next.delete(id); return next; });
    } catch { alert('Delete failed'); }
  }

  const importableCount = staging.filter(r => r.status === 'scraped' && !r.importedLeadId).length;

  return (
    <div className="space-y-5">
      {/* Step 1: Search */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div>
          <h3 className="font-semibold text-foreground">Step 1 — Find Websites</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Enter a topic and we'll search the web for you (free, no API key)</p>
        </div>
        <div className="flex gap-2">
          <Input
            value={topic}
            onChange={e => setTopic(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && doSearch()}
            placeholder="e.g. UK solar panel installers, SaaS marketing agencies"
            className="flex-1"
          />
          <Button onClick={doSearch} disabled={searching || !topic.trim()}>
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span className="ml-1.5 hidden sm:inline">{searching ? 'Searching...' : 'Search'}</span>
          </Button>
        </div>
        {/* Error or no-results state */}
        {searchError && (
          <div className="rounded-lg bg-destructive/5 border border-destructive/20 px-4 py-3 text-sm text-destructive">
            {searchError}
          </div>
        )}

        {searched && !searching && searchResults.length === 0 && !searchError && (
          <p className="text-sm text-muted-foreground">No results found for <strong>{topic}</strong>. DuckDuckGo may have rate-limited the server. Use manual URL paste below.</p>
        )}

        {/* Manual URL paste — always available, auto-opens on no results */}
        <div>
          <button
            type="button"
            onClick={() => setShowManual(v => !v)}
            className="text-xs text-primary underline underline-offset-2"
          >
            {showManual ? 'Hide' : 'Paste URLs manually instead'}
          </button>
          {showManual && (
            <div className="mt-2 space-y-2">
              <textarea
                value={manualUrls}
                onChange={e => setManualUrls(e.target.value)}
                placeholder="Paste one URL per line or comma-separated&#10;https://example.com&#10;https://another.com"
                rows={4}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              />
              <Button size="sm" onClick={addManualUrls} disabled={!manualUrls.trim()}>
                Add URLs to list
              </Button>
            </div>
          )}
        </div>

        {searchResults.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-foreground">{searchResults.length} result{searchResults.length !== 1 ? 's' : ''} — pick websites to scrape</p>
              <button
                onClick={toggleAllUrls}
                className="text-xs text-primary underline underline-offset-2"
              >
                {selectedUrls.size === searchResults.length ? 'Deselect all' : 'Select all'}
              </button>
            </div>
            <div className="divide-y divide-border rounded-lg border border-border overflow-hidden">
              {searchResults.map(r => (
                <label
                  key={r.url}
                  className={cn(
                    'flex items-start gap-3 p-3 cursor-pointer transition-colors hover:bg-muted/40',
                    selectedUrls.has(r.url) && 'bg-primary/5'
                  )}
                >
                  <input
                    type="checkbox"
                    checked={selectedUrls.has(r.url)}
                    onChange={() => toggleUrl(r.url)}
                    className="mt-0.5 shrink-0 h-4 w-4 rounded border-border accent-primary"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-medium text-sm text-foreground truncate">{r.title}</span>
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={e => e.stopPropagation()}
                        className="text-muted-foreground hover:text-primary shrink-0"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                    <p className="text-xs text-primary/70 truncate">{r.domain}</p>
                    {r.snippet && r.snippet !== 'Manually added URL' && (
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{r.snippet}</p>
                    )}
                  </div>
                </label>
              ))}
            </div>

            <Button
              onClick={doScrape}
              disabled={scraping || selectedUrls.size === 0}
              className="w-full sm:w-auto"
            >
              {scraping
                ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Scraping {selectedUrls.size} site{selectedUrls.size > 1 ? 's' : ''}...</>
                : <><Globe className="h-4 w-4 mr-2" />Scrape {selectedUrls.size} selected site{selectedUrls.size !== 1 ? 's' : ''}</>
              }
            </Button>
          </div>
        )}
      </div>

      {/* Step 2: Staging area */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-foreground">Step 2 — Review &amp; Import</h3>
            <p className="text-xs text-muted-foreground mt-0.5">All scraped results are held here. Review them, then import selected ones as leads.</p>
          </div>
          <button onClick={loadStaging} disabled={loadingStaging} className="text-muted-foreground hover:text-foreground">
            <RefreshCw className={cn('h-4 w-4', loadingStaging && 'animate-spin')} />
          </button>
        </div>

        {staging.length === 0 && !loadingStaging && (
          <p className="text-sm text-muted-foreground text-center py-8">No scraped results yet. Search for a topic above and scrape some websites.</p>
        )}

        {staging.length > 0 && (
          <>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={importableCount > 0 && selectedIds.size === importableCount}
                  onChange={toggleAllStaging}
                  className="h-4 w-4 rounded border-border accent-primary"
                />
                Select all importable ({importableCount})
              </label>
              {selectedIds.size > 0 && (
                <Button size="sm" onClick={doImport} disabled={importing}>
                  {importing
                    ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />Importing...</>
                    : <><Download className="h-3.5 w-3.5 mr-1.5" />Import {selectedIds.size} as lead{selectedIds.size !== 1 ? 's' : ''}</>
                  }
                </Button>
              )}
            </div>

            <div className="overflow-x-auto -mx-5 px-5">
              <table className="w-full text-sm min-w-[700px]">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground uppercase tracking-wide">
                    <th className="pb-2 pr-3 w-8"></th>
                    <th className="pb-2 pr-3 text-left">Company / Domain</th>
                    <th className="pb-2 pr-3 text-left">Email</th>
                    <th className="pb-2 pr-3 text-left">Phone</th>
                    <th className="pb-2 pr-3 text-left">LinkedIn</th>
                    <th className="pb-2 pr-3 text-left">Topic</th>
                    <th className="pb-2 text-left">Status</th>
                    <th className="pb-2 w-8"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {staging.map(r => {
                    const importable = r.status === 'scraped' && !r.importedLeadId;
                    return (
                      <tr key={r.id} className={cn('transition-colors', selectedIds.has(r.id) && 'bg-primary/5')}>
                        <td className="py-2.5 pr-3">
                          {importable && (
                            <input
                              type="checkbox"
                              checked={selectedIds.has(r.id)}
                              onChange={() => toggleStagingId(r.id)}
                              className="h-4 w-4 rounded border-border accent-primary"
                            />
                          )}
                        </td>
                        <td className="py-2.5 pr-3 max-w-[180px]">
                          <div className="font-medium text-foreground truncate">{r.companyName ?? r.domain}</div>
                          <a
                            href={r.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-primary/70 hover:underline truncate block"
                          >
                            {r.domain}
                          </a>
                        </td>
                        <td className="py-2.5 pr-3 text-xs text-muted-foreground max-w-[160px]">
                          {r.email
                            ? <a href={`mailto:${r.email}`} className="text-foreground hover:underline truncate block">{r.email}</a>
                            : <span className="opacity-40">—</span>
                          }
                        </td>
                        <td className="py-2.5 pr-3 text-xs">
                          {r.phone ?? <span className="text-muted-foreground opacity-40">—</span>}
                        </td>
                        <td className="py-2.5 pr-3 text-xs max-w-[120px]">
                          {r.linkedIn
                            ? <a href={r.linkedIn} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline truncate block">View</a>
                            : <span className="text-muted-foreground opacity-40">—</span>
                          }
                        </td>
                        <td className="py-2.5 pr-3 text-xs text-muted-foreground max-w-[100px]">
                          <span className="truncate block">{r.topic}</span>
                        </td>
                        <td className="py-2.5 pr-3">
                          {r.status === 'imported'
                            ? <Badge variant="outline" className="text-green-700 border-green-300 bg-green-50 text-xs whitespace-nowrap">Imported</Badge>
                            : r.status === 'failed'
                            ? <Badge variant="outline" className="text-red-700 border-red-300 bg-red-50 text-xs">Failed</Badge>
                            : <Badge variant="outline" className="text-blue-700 border-blue-300 bg-blue-50 text-xs">Ready</Badge>
                          }
                        </td>
                        <td className="py-2.5">
                          <button
                            onClick={() => deleteResult(r.id)}
                            className="text-muted-foreground hover:text-destructive transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function ScraperPage() {
  const router = useRouter();
  const createLead = useCreateLead();
  // Google Maps
  const [mapsKeyword, setMapsKeyword] = useState('');
  const [mapsCity, setMapsCity] = useState('');
  const [mapsMax, setMapsMax] = useState('20');
  const [mapsJob, setMapsJob] = useState<Job | null>(null);
  const [mapsLoading, setMapsLoading] = useState(false);

  // Justdial
  const [jdKeyword, setJdKeyword] = useState('');
  const [jdCity, setJdCity] = useState('');
  const [jdMax, setJdMax] = useState('20');
  const [jdJob, setJdJob] = useState<Job | null>(null);
  const [jdLoading, setJdLoading] = useState(false);

  // IndiaMart
  const [imKeyword, setImKeyword] = useState('');
  const [imMax, setImMax] = useState('20');
  const [imJob, setImJob] = useState<Job | null>(null);
  const [imLoading, setImLoading] = useState(false);

  // Website scraper
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [websiteResult, setWebsiteResult] = useState<any>(null);
  const [websiteLoading, setWebsiteLoading] = useState(false);

  // Email finder
  const [efFirst, setEfFirst] = useState('');
  const [efLast, setEfLast] = useState('');
  const [efDomain, setEfDomain] = useState('');
  const [efResult, setEfResult] = useState<any>(null);
  const [efLoading, setEfLoading] = useState(false);

  async function startMapsScrape() {
    setMapsLoading(true);
    try {
      const { data } = await api.post('/scraper/maps', { keyword: mapsKeyword, city: mapsCity, maxResults: parseInt(mapsMax) });
      setMapsJob({ jobId: data.jobId, status: 'running' });
      pollJob(data.jobId);
    } catch (err: any) {
      setMapsJob({ jobId: '', status: 'failed', error: err.response?.data?.error ?? 'Failed to start' });
    } finally {
      setMapsLoading(false);
    }
  }

  async function pollJob(jobId: string) {
    const interval = setInterval(async () => {
      try {
        const { data } = await api.get(`/scraper/jobs/${jobId}`);
        setMapsJob({ jobId, status: data.status, totalFound: data.totalFound, imported: data.imported, error: data.error });
        if (data.status === 'completed' || data.status === 'failed') clearInterval(interval);
      } catch { clearInterval(interval); }
    }, 3000);
  }

  async function startJustdialScrape() {
    setJdLoading(true);
    try {
      const { data } = await api.post('/scraper/justdial', { keyword: jdKeyword, city: jdCity, maxResults: parseInt(jdMax) });
      setJdJob({ jobId: data.jobId, status: 'running' });
      const interval = setInterval(async () => {
        try {
          const { data: s } = await api.get(`/scraper/jobs/${data.jobId}`);
          setJdJob({ jobId: data.jobId, status: s.status, totalFound: s.totalFound, imported: s.imported, error: s.error });
          if (s.status === 'completed' || s.status === 'failed') clearInterval(interval);
        } catch { clearInterval(interval); }
      }, 3000);
    } catch (err: any) {
      setJdJob({ jobId: '', status: 'failed', error: err.response?.data?.error ?? 'Failed' });
    } finally { setJdLoading(false); }
  }

  async function startIndiaMArtScrape() {
    setImLoading(true);
    try {
      const { data } = await api.post('/scraper/indiamart', { keyword: imKeyword, maxResults: parseInt(imMax) });
      setImJob({ jobId: data.jobId, status: 'running' });
      const interval = setInterval(async () => {
        try {
          const { data: s } = await api.get(`/scraper/jobs/${data.jobId}`);
          setImJob({ jobId: data.jobId, status: s.status, totalFound: s.totalFound, imported: s.imported, error: s.error });
          if (s.status === 'completed' || s.status === 'failed') clearInterval(interval);
        } catch { clearInterval(interval); }
      }, 3000);
    } catch (err: any) {
      setImJob({ jobId: '', status: 'failed', error: err.response?.data?.error ?? 'Failed' });
    } finally { setImLoading(false); }
  }

  async function scrapeWebsite() {
    setWebsiteLoading(true);
    setWebsiteResult(null);
    try {
      const { data } = await api.post('/scraper/website', { url: websiteUrl });
      setWebsiteResult(data);
    } catch (err: any) {
      setWebsiteResult({ error: err.response?.data?.error ?? 'Scrape failed' });
    } finally {
      setWebsiteLoading(false);
    }
  }

  async function findEmail() {
    setEfLoading(true);
    setEfResult(null);
    try {
      const { data } = await api.post('/scraper/find-email', { firstName: efFirst, lastName: efLast, domain: efDomain });
      setEfResult(data);
    } catch (err: any) {
      setEfResult({ error: err.response?.data?.error ?? 'Failed' });
    } finally {
      setEfLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Lead Generation</h1>
        <p className="text-sm text-muted-foreground">Scrape businesses, find contacts, and auto-import leads</p>
      </div>

      <Tabs defaultValue="webfinder">
        <TabsList className="flex-wrap">
          <TabsTrigger value="webfinder"><Search className="h-4 w-4 mr-2" />Web Finder</TabsTrigger>
          <TabsTrigger value="maps"><MapPin className="h-4 w-4 mr-2" />Google Maps</TabsTrigger>
          <TabsTrigger value="justdial"><Store className="h-4 w-4 mr-2" />Justdial</TabsTrigger>
          <TabsTrigger value="indiamart"><Store className="h-4 w-4 mr-2" />IndiaMart</TabsTrigger>
          <TabsTrigger value="website"><Globe className="h-4 w-4 mr-2" />Website</TabsTrigger>
          <TabsTrigger value="email"><Mail className="h-4 w-4 mr-2" />Email Finder</TabsTrigger>
        </TabsList>

        {/* Web Finder */}
        <TabsContent value="webfinder" className="mt-4">
          <WebFinderTab />
        </TabsContent>

        {/* Google Maps */}
        <TabsContent value="maps" className="mt-4 space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div>
              <h3 className="font-semibold text-foreground">Google Maps Scraper</h3>
              <p className="text-sm text-muted-foreground">Find businesses by keyword and city, auto-import as leads</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Business type *</Label>
                <Input value={mapsKeyword} onChange={(e) => setMapsKeyword(e.target.value)} placeholder="e.g. restaurants, gyms, lawyers" />
              </div>
              <div className="space-y-1.5">
                <Label>City *</Label>
                <Input value={mapsCity} onChange={(e) => setMapsCity(e.target.value)} placeholder="e.g. Mumbai, Delhi" />
              </div>
              <div className="space-y-1.5">
                <Label>Max results</Label>
                <Input type="number" value={mapsMax} onChange={(e) => setMapsMax(e.target.value)} min="5" max="100" />
              </div>
            </div>

            <Button onClick={startMapsScrape} disabled={mapsLoading || !mapsKeyword || !mapsCity || mapsJob?.status === 'running'}>
              {mapsLoading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Starting...</> : <><Search className="h-4 w-4 mr-2" />Start scraping</>}
            </Button>

            {mapsJob && (
              <div className={cn('rounded-lg p-4 space-y-2', mapsJob.status === 'completed' ? 'bg-green-50 border border-green-200' : mapsJob.status === 'failed' ? 'bg-red-50 border border-red-200' : 'bg-blue-50 border border-blue-200')}>
                <div className="flex items-center gap-2">
                  {mapsJob.status === 'completed' ? <CheckCircle2 className="h-4 w-4 text-green-600" /> :
                   mapsJob.status === 'failed' ? <AlertCircle className="h-4 w-4 text-red-600" /> :
                   <Loader2 className="h-4 w-4 animate-spin text-blue-600" />}
                  <span className="text-sm font-medium capitalize">{mapsJob.status === 'running' ? 'Scraping in progress...' : mapsJob.status}</span>
                </div>
                {mapsJob.status === 'completed' && (
                  <div className="flex gap-4 text-sm">
                    <span className="text-green-700"><strong>{mapsJob.imported}</strong> leads imported</span>
                    <span className="text-muted-foreground">{mapsJob.totalFound} found total</span>
                  </div>
                )}
                {mapsJob.error && <p className="text-sm text-red-700">{mapsJob.error}</p>}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <p className="text-xs text-muted-foreground">⚠️ Scraping adds a 2-3s delay between requests to be respectful. Large scrapes (50+ results) may take several minutes. Scraped leads appear in <strong>/leads</strong> with source = scraper.</p>
          </div>
        </TabsContent>

        {/* Justdial */}
        <TabsContent value="justdial" className="mt-4 space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div>
              <h3 className="font-semibold text-foreground">Justdial Scraper</h3>
              <p className="text-sm text-muted-foreground">Scrape Indian businesses from Justdial directory</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5 col-span-1">
                <Label>Business type *</Label>
                <Input value={jdKeyword} onChange={(e) => setJdKeyword(e.target.value)} placeholder="e.g. CA firms, hospitals" />
              </div>
              <div className="space-y-1.5">
                <Label>City *</Label>
                <Input value={jdCity} onChange={(e) => setJdCity(e.target.value)} placeholder="e.g. Mumbai" />
              </div>
              <div className="space-y-1.5">
                <Label>Max results</Label>
                <Input type="number" value={jdMax} onChange={(e) => setJdMax(e.target.value)} min="5" max="100" />
              </div>
            </div>
            <Button onClick={startJustdialScrape} disabled={jdLoading || !jdKeyword || !jdCity || jdJob?.status === 'running'}>
              {jdLoading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Starting...</> : <><Search className="h-4 w-4 mr-2" />Scrape Justdial</>}
            </Button>
            {jdJob && (
              <div className={cn('rounded-lg p-4 space-y-1', jdJob.status === 'completed' ? 'bg-green-50 border border-green-200' : jdJob.status === 'failed' ? 'bg-red-50 border border-red-200' : 'bg-blue-50 border border-blue-200')}>
                <div className="flex items-center gap-2">
                  {jdJob.status === 'completed' ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : jdJob.status === 'failed' ? <AlertCircle className="h-4 w-4 text-red-600" /> : <Loader2 className="h-4 w-4 animate-spin text-blue-600" />}
                  <span className="text-sm font-medium capitalize">{jdJob.status === 'running' ? 'Scraping...' : jdJob.status}</span>
                </div>
                {jdJob.status === 'completed' && <p className="text-sm text-green-700"><strong>{jdJob.imported}</strong> leads imported · {jdJob.totalFound} found</p>}
                {jdJob.error && <p className="text-sm text-red-700">{jdJob.error}</p>}
              </div>
            )}
          </div>
        </TabsContent>

        {/* IndiaMart */}
        <TabsContent value="indiamart" className="mt-4 space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div>
              <h3 className="font-semibold text-foreground">IndiaMart Scraper</h3>
              <p className="text-sm text-muted-foreground">Scrape B2B suppliers and manufacturers from IndiaMart</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Product/Service *</Label>
                <Input value={imKeyword} onChange={(e) => setImKeyword(e.target.value)} placeholder="e.g. textile manufacturers, steel suppliers" />
              </div>
              <div className="space-y-1.5">
                <Label>Max results</Label>
                <Input type="number" value={imMax} onChange={(e) => setImMax(e.target.value)} min="5" max="100" />
              </div>
            </div>
            <Button onClick={startIndiaMArtScrape} disabled={imLoading || !imKeyword || imJob?.status === 'running'}>
              {imLoading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Starting...</> : <><Search className="h-4 w-4 mr-2" />Scrape IndiaMart</>}
            </Button>
            {imJob && (
              <div className={cn('rounded-lg p-4 space-y-1', imJob.status === 'completed' ? 'bg-green-50 border border-green-200' : imJob.status === 'failed' ? 'bg-red-50 border border-red-200' : 'bg-blue-50 border border-blue-200')}>
                <div className="flex items-center gap-2">
                  {imJob.status === 'completed' ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : imJob.status === 'failed' ? <AlertCircle className="h-4 w-4 text-red-600" /> : <Loader2 className="h-4 w-4 animate-spin text-blue-600" />}
                  <span className="text-sm font-medium capitalize">{imJob.status === 'running' ? 'Scraping...' : imJob.status}</span>
                </div>
                {imJob.status === 'completed' && <p className="text-sm text-green-700"><strong>{imJob.imported}</strong> leads imported · {imJob.totalFound} found</p>}
                {imJob.error && <p className="text-sm text-red-700">{imJob.error}</p>}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Website scraper */}
        <TabsContent value="website" className="mt-4 space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div>
              <h3 className="font-semibold text-foreground">Website Contact Extractor</h3>
              <p className="text-sm text-muted-foreground">Extract email addresses and phone numbers from any website</p>
            </div>

            <div className="flex gap-3">
              <Input value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} placeholder="https://company.com" className="flex-1" />
              <Button onClick={scrapeWebsite} disabled={websiteLoading || !websiteUrl}>
                {websiteLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe className="h-4 w-4" />}
              </Button>
            </div>

            {websiteResult && !websiteResult.error && (
              <div className="space-y-3">
                {websiteResult.emails?.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1.5">EMAILS FOUND</p>
                    <div className="flex flex-wrap gap-2">
                      {websiteResult.emails.map((e: string) => (
                        <Badge key={e} variant="outline" className="font-mono text-xs">{e}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                {websiteResult.phones?.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1.5">PHONES FOUND</p>
                    <div className="flex flex-wrap gap-2">
                      {websiteResult.phones.map((p: string) => (
                        <Badge key={p} variant="outline" className="font-mono text-xs">{p}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                {websiteResult.emails?.length === 0 && websiteResult.phones?.length === 0 && (
                  <p className="text-sm text-muted-foreground">No contact information found on this website.</p>
                )}
              </div>
            )}
            {websiteResult?.error && <p className="text-sm text-destructive">{websiteResult.error}</p>}
          </div>
        </TabsContent>

        {/* Email finder */}
        <TabsContent value="email" className="mt-4 space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div>
              <h3 className="font-semibold text-foreground">Email Finder</h3>
              <p className="text-sm text-muted-foreground">Find and verify a business email from name + company domain</p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>First name *</Label>
                <Input value={efFirst} onChange={(e) => setEfFirst(e.target.value)} placeholder="John" />
              </div>
              <div className="space-y-1.5">
                <Label>Last name *</Label>
                <Input value={efLast} onChange={(e) => setEfLast(e.target.value)} placeholder="Smith" />
              </div>
              <div className="space-y-1.5">
                <Label>Domain *</Label>
                <Input value={efDomain} onChange={(e) => setEfDomain(e.target.value)} placeholder="company.com" />
              </div>
            </div>

            <Button onClick={findEmail} disabled={efLoading || !efFirst || !efLast || !efDomain}>
              {efLoading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Finding...</> : <><Mail className="h-4 w-4 mr-2" />Find email</>}
            </Button>

            {efResult && !efResult.error && (
              <div className="rounded-lg border border-border p-4 space-y-3">
                {efResult.email ? (
                  <>
                    <div className="flex items-center gap-2">
                      {efResult.verified ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : <AlertCircle className="h-4 w-4 text-yellow-600" />}
                      <span className="font-mono font-semibold text-foreground">{efResult.email}</span>
                      <Badge variant="outline" className={efResult.verified ? 'text-green-700 border-green-300' : 'text-yellow-700 border-yellow-300'}>
                        {efResult.verified ? 'Verified' : 'Unverified'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">Confidence: {Math.round(efResult.confidence * 100)}%</p>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={createLead.isPending}
                      onClick={async () => {
                        const lead = await createLead.mutateAsync({
                          firstName: efFirst,
                          lastName: efLast,
                          email: efResult.email,
                          company: efDomain.replace(/^www\./, ''),
                          source: 'website' as any,
                        });
                        router.push(`/leads/${lead.id}`);
                      }}
                    >
                      <UserPlus className="h-3.5 w-3.5 mr-1.5" />
                      {createLead.isPending ? 'Creating...' : 'Create lead from this email'}
                    </Button>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">No email found for this person.</p>
                )}
              </div>
            )}
            {efResult?.error && <p className="text-sm text-destructive">{efResult.error}</p>}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
