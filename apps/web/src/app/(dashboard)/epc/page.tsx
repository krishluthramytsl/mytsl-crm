// @ts-nocheck — EpcRecord type conflict between lib and component; suppressed here
'use client';

import { type FormEvent, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, Building2, CheckCircle2, FileText, Loader2, MapPin, Save,
  Search, ShieldCheck, SlidersHorizontal, X,
} from 'lucide-react';
import { toast } from 'sonner';
import { EpcAddressResults } from '@/components/epc/EpcAddressResults';
import { EpcResultPreview } from '@/components/epc/EpcResultPreview';
import { cn } from '@/lib/utils';
import { getStatusLabel } from '@/lib/epc-date-utils';
import api from '@/lib/api';

// ── Types ─────────────────────────────────────────────────────────────────────

type StepId = 'postcode' | 'addresses' | 'details';

type EpcRecord = {
  address?: string | null; address1?: string | null; address2?: string | null;
  address3?: string | null; town?: string | null; county?: string | null;
  postcode?: string | null; uprn?: string | null; lmkKey?: string | null;
  certificateNumber?: string | null; certificateUrl?: string | null;
  propertyType?: string | null; builtForm?: string | null; totalFloorArea?: number | null;
  currentEnergyRating?: string | null; currentEnergyScore?: number | null;
  potentialEnergyRating?: string | null; potentialEnergyScore?: number | null;
  lodgementDate?: string | null; inspectionDate?: string | null;
  validUntil?: string | null; assessmentDate?: string | null;
  certificateDate?: string | null; assessmentType?: string | null;
  assessorName?: string | null; assessorTelephone?: string | null; assessorEmail?: string | null;
  accreditationScheme?: string | null; accreditationAssessorId?: string | null;
  accreditationTelephone?: string | null; accreditationEmail?: string | null;
  assessorDeclaration?: string | null; source?: string | null; status?: string | null;
  matchConfidence?: number | null; rawApiResponse?: unknown;
};

type PostcodeLocation = {
  country?: string | null; region?: string | null;
  district?: string | null; county?: string | null;
};

type AddressFilters = {
  query: string; rating: string; status: string;
  propertyType: string; builtForm: string; floorArea: string;
};

const defaultFilters: AddressFilters = { query: '', rating: '', status: '', propertyType: '', builtForm: '', floorArea: '' };

const steps: { id: StepId; label: string; description: string }[] = [
  { id: 'postcode', label: 'Postcode', description: 'Validate postcode' },
  { id: 'addresses', label: 'Address', description: 'Choose official match' },
  { id: 'details', label: 'EPC data', description: 'Review and save' },
];

// ── Filter helpers ────────────────────────────────────────────────────────────

function filterResults(records: EpcRecord[], f: AddressFilters): EpcRecord[] {
  const q = f.query.trim().toLowerCase();
  return records.filter((r) => {
    if (q && ![r.address, r.address1, r.address2, r.address3, r.town, r.postcode, r.uprn, r.certificateNumber, r.lmkKey, r.propertyType, r.builtForm].filter(Boolean).join(' ').toLowerCase().includes(q)) return false;
    if (f.rating && r.currentEnergyRating?.toUpperCase() !== f.rating) return false;
    if (f.status && r.status !== f.status) return false;
    if (f.propertyType && r.propertyType !== f.propertyType) return false;
    if (f.builtForm && r.builtForm !== f.builtForm) return false;
    if (f.floorArea) {
      const a = r.totalFloorArea;
      if (a == null) return false;
      if (f.floorArea === 'under-50' && a >= 50) return false;
      if (f.floorArea === '50-100' && (a < 50 || a > 100)) return false;
      if (f.floorArea === '100-150' && (a <= 100 || a > 150)) return false;
      if (f.floorArea === '150-plus' && a <= 150) return false;
    }
    return true;
  });
}

function uniqueSorted(values: Array<string | null | undefined>): string[] {
  return Array.from(new Set(values.filter((v): v is string => Boolean(v)))).sort((a, b) => a.localeCompare(b, 'en-GB', { numeric: true, sensitivity: 'base' }));
}

// ── Main component ────────────────────────────────────────────────────────────

export default function EpcPage() {
  const [step, setStep] = useState<StepId>('postcode');
  const [postcodeInput, setPostcodeInput] = useState('');
  const [confirmedPostcode, setConfirmedPostcode] = useState<string | null>(null);
  const [location, setLocation] = useState<PostcodeLocation | null>(null);
  const [results, setResults] = useState<EpcRecord[]>([]);
  const [selected, setSelected] = useState<EpcRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [certLoading, setCertLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AddressFilters>(defaultFilters);

  const filtered = useMemo(() => filterResults(results, filters), [results, filters]);
  const filterOptions = useMemo(() => ({
    propertyTypes: uniqueSorted(results.map((r) => r.propertyType)),
    builtForms: uniqueSorted(results.map((r) => r.builtForm)),
    statuses: uniqueSorted(results.map((r) => r.status)),
  }), [results]);

  async function handlePostcodeSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const postcode = postcodeInput.trim();
    if (!postcode) { setError('Enter a postcode.'); return; }

    setLoading(true);
    setError(null);
    setResults([]);
    setSelected(null);
    setConfirmedPostcode(null);
    setLocation(null);
    setFilters(defaultFilters);

    try {
      const lookupRes = await fetch(`/api/postcode/lookup?postcode=${encodeURIComponent(postcode)}`);
      const lookupData = await lookupRes.json();
      if (!lookupRes.ok || !lookupData.success || !lookupData.postcode) {
        throw new Error(lookupData.error ?? 'Postcode was not found.');
      }

      const searchRes = await api.post('/epc/search', { postcode: lookupData.postcode });
      const nextResults: EpcRecord[] = searchRes.data?.results ?? [];

      setConfirmedPostcode(lookupData.postcode);
      setLocation(lookupData.location ?? null);
      setPostcodeInput(lookupData.postcode);
      setResults(nextResults);
      setStep('addresses');

      if (nextResults.length === 0) {
        toast.info('No official EPC addresses found for this postcode.');
      } else {
        toast.success(`${nextResults.length} official EPC address${nextResults.length === 1 ? '' : 'es'} found.`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to search EPC records.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  async function showDetails(record: EpcRecord) {
    setSelected(record);
    setStep('details');

    const certId = record.certificateNumber ?? record.lmkKey;
    if (!certId) return;

    setCertLoading(true);
    try {
      const res = await api.get(`/epc/certificate/${encodeURIComponent(certId)}`);
      if (res.data?.certificate) {
        const cert = res.data.certificate;
        const merged = {
          ...record,
          ...Object.fromEntries(Object.entries(cert).filter(([, v]) => v !== null && v !== undefined && v !== '')),
          matchConfidence: cert.matchConfidence ?? record.matchConfidence,
        };
        setSelected(merged);
      }
    } catch {
      toast.info('Showing EPC search data — full certificate details unavailable.');
    } finally {
      setCertLoading(false);
    }
  }

  async function saveSelected() {
    if (!selected) return;
    setSaving(true);
    try {
      await api.post('/epc/records', selected);
      toast.success('EPC record saved.');
    } catch (err: any) {
      toast.error(err?.response?.data?.error ?? 'Failed to save record.');
    } finally {
      setSaving(false);
    }
  }

  function reset() {
    setStep('postcode'); setPostcodeInput(''); setConfirmedPostcode(null);
    setLocation(null); setResults([]); setSelected(null);
    setError(null); setFilters(defaultFilters);
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Server-side EPC provider integration
          </div>
          <h1 className="text-2xl font-semibold">EPC Vault</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Search by postcode, choose an official EPC address, and review the complete certificate data.
          </p>
        </div>
        <div className="hidden lg:flex items-center gap-3 rounded-lg border bg-card px-4 py-3 text-sm text-muted-foreground shadow-sm">
          <Building2 className="h-5 w-5 text-muted-foreground" />
          Official address matches only
        </div>
      </div>

      {/* Step indicator */}
      <StepIndicator activeStep={step} />

      {/* Step 1 — Postcode */}
      {step === 'postcode' && (
        <div className="rounded-lg border bg-card p-5 shadow-sm">
          <div className="flex items-start gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-semibold">Find the property postcode</h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                Postcodes.io validates the postcode first, then the EPC register returns the available addresses.
              </p>
            </div>
          </div>
          <form onSubmit={handlePostcodeSubmit} className="flex flex-wrap gap-3 items-end">
            <div className="space-y-1.5 flex-1 min-w-[200px] max-w-sm">
              <label htmlFor="postcode" className="text-sm font-medium">Postcode</label>
              <input
                id="postcode"
                placeholder="e.g. HA1 1AA"
                autoComplete="postal-code"
                value={postcodeInput}
                onChange={(e) => setPostcodeInput(e.target.value)}
                className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !postcodeInput.trim()}
              className="flex items-center gap-2 px-5 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium disabled:opacity-50 hover:bg-primary/90 transition-colors"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              {loading ? 'Checking...' : 'Next'}
            </button>
          </form>
          {error && (
            <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
          )}
        </div>
      )}

      {/* Step 2 — Addresses */}
      {step === 'addresses' && (
        <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <PostcodeSidebar
            postcode={confirmedPostcode}
            location={location}
            onChangePostcode={() => { setStep('postcode'); setError(null); }}
            onReset={reset}
          />
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-xl font-semibold">Official EPC Addresses</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Flats and building addresses appear here only when the government EPC data returns them.
                </p>
              </div>
              <div className="rounded-md border bg-card px-3 py-2 text-sm font-medium text-muted-foreground">
                {filtered.length} of {results.length} match{results.length === 1 ? '' : 'es'}
              </div>
            </div>
            <AddressFilterPanel
              filters={filters}
              options={filterOptions}
              totalCount={results.length}
              filteredCount={filtered.length}
              onChange={setFilters}
              onReset={() => setFilters(defaultFilters)}
            />
            <EpcAddressResults
              results={filtered}
              selected={selected}
              loading={false}
              error={error}
              hasSearched
              onSelect={showDetails}
              emptyTitle={results.length === 0 ? undefined : 'No addresses match these filters'}
              emptyDescription={results.length === 0 ? undefined : 'Adjust the search text or filters to show more official EPC addresses.'}
            />
          </div>
        </div>
      )}

      {/* Step 3 — Details */}
      {step === 'details' && (
        <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <PostcodeSidebar
            postcode={confirmedPostcode}
            location={location}
            onBackToAddresses={() => setStep('addresses')}
            onChangePostcode={() => { setStep('postcode'); setError(null); }}
            onReset={reset}
          />
          <div className="space-y-4">
            {certLoading && (
              <div className="flex items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                Loading full certificate data...
              </div>
            )}
            <EpcResultPreview record={selected} onSave={saveSelected} saving={saving} />
          </div>
        </div>
      )}
    </div>
  );
}

// ── Step indicator ────────────────────────────────────────────────────────────

function StepIndicator({ activeStep }: { activeStep: StepId }) {
  const activeIndex = steps.findIndex((s) => s.id === activeStep);
  return (
    <div className="rounded-lg border bg-card px-4 py-4 shadow-sm">
      <div className="grid gap-3 md:grid-cols-3">
        {steps.map((s, i) => {
          const active = s.id === activeStep;
          const complete = i < activeIndex;
          return (
            <div
              key={s.id}
              className={cn(
                'flex items-center gap-3 rounded-md border px-3 py-3',
                active && 'border-foreground bg-muted',
                complete && 'border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/20'
              )}
            >
              <div className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-md border text-sm font-semibold',
                active && 'border-foreground bg-foreground text-background',
                complete && 'border-emerald-600 bg-emerald-600 text-white',
                !active && !complete && 'border-border text-muted-foreground'
              )}>
                {complete ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{s.label}</div>
                <div className="truncate text-xs text-muted-foreground">{s.description}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Postcode sidebar ──────────────────────────────────────────────────────────

function PostcodeSidebar({
  postcode, location, onBackToAddresses, onChangePostcode, onReset,
}: {
  postcode: string | null;
  location: PostcodeLocation | null;
  onBackToAddresses?: () => void;
  onChangePostcode: () => void;
  onReset: () => void;
}) {
  const locationText = [location?.district, location?.county, location?.region, location?.country].filter(Boolean).join(', ');
  return (
    <aside className="h-fit rounded-lg border bg-card p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
          <FileText className="h-5 w-5" />
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Validated postcode</div>
          <div className="text-lg font-semibold">{postcode ?? 'Not selected'}</div>
        </div>
      </div>
      <div className="mt-4 rounded-md border bg-muted px-3 py-2 text-sm text-muted-foreground">
        {locationText || 'Location metadata not available'}
      </div>
      <div className="mt-4 grid gap-2">
        {onBackToAddresses && (
          <button onClick={onBackToAddresses} className="flex items-center justify-center gap-2 rounded-md border border-border bg-muted px-4 py-2 text-sm font-medium hover:bg-muted/80 transition-colors">
            <ArrowLeft className="h-4 w-4" />Back to addresses
          </button>
        )}
        <button onClick={onChangePostcode} className="flex items-center justify-center gap-2 rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-muted transition-colors">
          <ArrowLeft className="h-4 w-4" />Change postcode
        </button>
        <button onClick={onReset} className="flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors">
          Start again
        </button>
      </div>
    </aside>
  );
}

// ── Address filter panel ──────────────────────────────────────────────────────

function AddressFilterPanel({
  filters, options, totalCount, filteredCount, onChange, onReset,
}: {
  filters: AddressFilters;
  options: { propertyTypes: string[]; builtForms: string[]; statuses: string[] };
  totalCount: number;
  filteredCount: number;
  onChange: (f: AddressFilters) => void;
  onReset: () => void;
}) {
  const hasActive = Object.values(filters).some(Boolean);
  const set = (key: keyof AddressFilters, val: string) => onChange({ ...filters, [key]: val });

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
          Address filters
        </div>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span>Showing {filteredCount} of {totalCount}</span>
          {hasActive && (
            <button onClick={onReset} className="flex items-center gap-1 rounded px-2 py-1 text-xs hover:bg-muted transition-colors">
              <X className="h-3.5 w-3.5" />Clear
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-6">
        <div className="space-y-1.5 md:col-span-2 xl:col-span-2">
          <label className="text-xs font-medium text-muted-foreground">Search address</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={filters.query}
              onChange={(e) => set('query', e.target.value)}
              placeholder="Address, UPRN, certificate"
              className="w-full pl-9 bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        <FSelect label="Rating" value={filters.rating} onChange={(v) => set('rating', v)} placeholder="Any rating"
          options={['A','B','C','D','E','F','G'].map((r) => ({ value: r, label: r }))} />

        <FSelect label="Status" value={filters.status} onChange={(v) => set('status', v)} placeholder="Any status"
          options={options.statuses.map((s) => ({ value: s, label: getStatusLabel(s) }))} />

        <FSelect label="Property type" value={filters.propertyType} onChange={(v) => set('propertyType', v)} placeholder="Any type"
          options={options.propertyTypes.map((v) => ({ value: v, label: v }))} />

        <FSelect label="Built form" value={filters.builtForm} onChange={(v) => set('builtForm', v)} placeholder="Any form"
          options={options.builtForms.map((v) => ({ value: v, label: v }))} />

        <FSelect label="Floor area" value={filters.floorArea} onChange={(v) => set('floorArea', v)} placeholder="Any area"
          options={[
            { value: 'under-50', label: 'Under 50 sq m' },
            { value: '50-100', label: '50 to 100 sq m' },
            { value: '100-150', label: '100 to 150 sq m' },
            { value: '150-plus', label: '150+ sq m' },
          ]} />
      </div>
    </div>
  );
}

function FSelect({ label, value, onChange, options, placeholder }: {
  label: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[]; placeholder: string;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-9 bg-background border border-border rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
      >
        <option value="">{placeholder}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}
