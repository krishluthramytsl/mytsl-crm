'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { MapPin, Globe, Mail, Loader2, CheckCircle2, AlertCircle, Search, Store, UserPlus } from 'lucide-react';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { useCreateLead } from '@/hooks/useLeads';
import { useRouter } from 'next/navigation';

type JobStatus = 'idle' | 'running' | 'completed' | 'failed';

interface Job {
  jobId: string;
  status: JobStatus;
  totalFound?: number;
  imported?: number;
  error?: string;
}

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

      <Tabs defaultValue="maps">
        <TabsList className="flex-wrap">
          <TabsTrigger value="maps"><MapPin className="h-4 w-4 mr-2" />Google Maps</TabsTrigger>
          <TabsTrigger value="justdial"><Store className="h-4 w-4 mr-2" />Justdial</TabsTrigger>
          <TabsTrigger value="indiamart"><Store className="h-4 w-4 mr-2" />IndiaMart</TabsTrigger>
          <TabsTrigger value="website"><Globe className="h-4 w-4 mr-2" />Website</TabsTrigger>
          <TabsTrigger value="email"><Mail className="h-4 w-4 mr-2" />Email Finder</TabsTrigger>
        </TabsList>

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
                          source: 'website',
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
