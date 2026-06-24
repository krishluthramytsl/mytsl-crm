'use client';

import {
  BarChart3, CheckCircle2, Clock3, Database, Download,
  ExternalLink, FileSpreadsheet, Loader2, Mail, MapPin,
  Phone, Ruler, Search, ShieldCheck, SlidersHorizontal,
  Sparkles, Trash2, TrendingUp,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { GenerateLeadResponse, Lead } from '@/lib/lead-types';

const countries = ['United Kingdom', 'United States', 'United Arab Emirates', 'India', 'Canada', 'Australia', 'Germany', 'France', 'Singapore'];

const countryPostcodePlaceholder: Record<string, string> = {
  'United Kingdom': 'e.g. SW1A 1AA or E1 6RF',
  'United States': 'e.g. 10001 or 90210',
  'India': 'e.g. 110001 or 400001',
  'Canada': 'e.g. M5V 2T6 or V6B 1A1',
  'Australia': 'e.g. 2000 or 3000',
  'Germany': 'e.g. 10115 or 80331',
  'France': 'e.g. 75001 or 13001',
  'Singapore': 'e.g. 018956 or 038987',
  'United Arab Emirates': 'Enter city (e.g. Dubai) or type All',
};
type LeadSort = 'score' | 'rating' | 'reviews' | 'name';
type LeadQuality = 'all' | 'hot' | 'verified' | 'contactable' | 'website';
type AreaFilter = 'all' | 'inside' | 'outside';
type RadiusUnit = 'km' | 'miles';
type EmailTemplateKey = 'welcome' | 'followup' | 'leads';

const sourceStatusItems: Array<[string, string, LucideIcon]> = [
  ['Location locked', 'Prompt + postcode + country', CheckCircle2],
  ['Source status', 'Live providers', Database],
  ['Bulk mode', 'Export ready', BarChart3],
];

function cx(...classes: Array<string | false | undefined>) {
  return classes.filter(Boolean).join(' ');
}

async function getExportBlob(leads: Lead[], format: 'csv' | 'xlsx') {
  const response = await fetch('/api/lead-intelligence/export', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ leads, format }),
  });
  if (!response.ok) throw new Error('Export failed. Please try again.');
  return response.blob();
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

async function exportLeads(leads: Lead[], format: 'csv' | 'xlsx') {
  downloadBlob(await getExportBlob(leads, format), `mytsl-crm-leads.${format}`);
}

const emailTemplates: Record<EmailTemplateKey, { label: string; subject: string; body: string }> = {
  welcome: {
    label: 'Welcome Email',
    subject: 'Welcome — we look forward to working with you',
    body: ['Dear [Client Name],', '', 'Thank you for your interest. We look forward to assisting you.', '', 'Kind regards,', 'My-TSL CRM Team'].join('\n'),
  },
  followup: {
    label: 'Follow-up Email',
    subject: 'Following up on your enquiry',
    body: ['Dear [Client Name],', '', 'I hope you are well. I am following up regarding your enquiry. Please let us know a convenient time to connect.', '', 'Kind regards,', 'My-TSL CRM Team'].join('\n'),
  },
  leads: {
    label: 'Lead Export Email',
    subject: 'My-TSL CRM leads export',
    body: ['Hello,', '', 'Please find attached the latest leads export generated from My-TSL CRM Lead Intelligence.', '', 'Kind regards,', 'My-TSL CRM Team'].join('\n'),
  },
};

async function sendEmailWithAttachment({ to, bulk, attachCsv, subject, body, leads }: { to?: string; bulk?: boolean; attachCsv?: boolean; subject: string; body: string; leads: Lead[] }) {
  let response: Response;
  try {
    response = await fetch('/api/lead-intelligence/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, bulk, attachCsv, subject, body, leads }),
    });
  } catch {
    throw new Error('Could not reach the email service. Make sure the app server is running, then try again.');
  }
  const text = await response.text();
  const data = text ? (() => { try { return JSON.parse(text); } catch { return { error: text }; } })() : {};
  if (!response.ok) throw new Error(data.error || 'Email sending failed.');
  return data as { ok: boolean; sent?: number; sentEmails?: string[]; failed?: Array<{ email: string; error: string }> };
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label className="mb-2.5 block text-xs font-bold uppercase tracking-wide text-muted-foreground">{children}</label>;
}

function inputClass() {
  return 'h-11 w-full rounded-lg border border-input bg-background px-4 text-sm font-medium text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground hover:border-border focus:border-primary focus:ring-2 focus:ring-primary/20';
}

function promptClass() {
  return 'min-h-20 w-full resize-y rounded-lg border border-input bg-background px-4 py-3 text-sm font-medium leading-6 text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground hover:border-border focus:border-primary focus:ring-2 focus:ring-primary/20';
}

const actionButtonBase = 'inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-semibold shadow-sm ring-1 ring-inset transition hover:-translate-y-0.5 hover:shadow-md disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50';

function displayCell(value: unknown) {
  const text = String(value ?? '').trim();
  return text || 'Not available';
}

function normalizedLeadText(value?: string) {
  return (value ?? '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
}

function domainFromUrl(value?: string) {
  if (!value) return '';
  try {
    const href = /^(https?:)?\/\//i.test(value) ? value : `https://${value}`;
    return new URL(href).hostname.replace(/^www\./, '').toLowerCase();
  } catch { return ''; }
}

function leadExcludeKeys(lead: Lead) {
  const name = normalizedLeadText(lead.companyName);
  const address = normalizedLeadText(lead.location);
  const domain = domainFromUrl(lead.websiteUrl);
  const phone = (lead.phoneNumber ?? '').replace(/\D/g, '');
  const providerId = normalizedLeadText(lead.id.replace(/^(google|serpapi|serper)_/i, ''));
  return [
    providerId && `id:${providerId}`,
    domain && `domain:${domain}`,
    phone.length >= 7 && `phone:${phone}`,
    name && address && `name-address:${name}|${address}`,
    name && phone.length >= 7 && `name-phone:${name}|${phone}`,
    name && domain && `name-domain:${name}|${domain}`,
  ].filter(Boolean) as string[];
}

function distanceLabel(lead: Lead, unit: RadiusUnit) {
  const value = unit === 'miles' ? lead.distanceMiles : lead.distanceKm;
  return value == null ? 'Provider only' : `${value.toFixed(2)} ${unit}`;
}

function normalizeFilterText(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
}

function postcodeOutcode(value: string) {
  return value.trim().toUpperCase().split(/\s+/)[0] ?? '';
}

function isAllPostcode(value?: string) {
  return ['all', 'any', '*'].includes((value ?? '').trim().toLowerCase());
}

function leadArea(lead: Lead) {
  if (lead.city.trim() && !isAllPostcode(lead.city)) return lead.city;
  const parts = lead.location
    .replace(/\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/i, '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .filter((part) => !/^(united kingdom|uk|england|scotland|wales|northern ireland)$/i.test(part));
  return parts[parts.length - 1] || (!isAllPostcode(lead.postcode) ? lead.postcode : '');
}

function isInsidePostcodeArea(lead: Lead, intent?: GenerateLeadResponse['promptIntent']) {
  if (!intent) return true;
  if (isAllPostcode(intent.postcode)) return true;
  const address = normalizeFilterText(lead.location);
  const postcode = normalizeFilterText(intent.postcode);
  const outcode = normalizeFilterText(intent.outcode ?? postcodeOutcode(intent.postcode));
  if (intent.country === 'United Kingdom') return Boolean((postcode && address.includes(postcode)) || (outcode && address.includes(outcode)));
  return Boolean(postcode && address.includes(postcode));
}

function searchableText(lead: Lead) {
  return [lead.companyName, lead.businessCategory, lead.city, lead.state, lead.country, lead.postcode, lead.location, lead.contactPersonName, lead.emailAddress, lead.phoneNumber, lead.websiteUrl, lead.linkedInUrl, lead.googleMapsUrl, lead.distanceKm, lead.distanceMiles, lead.googleRating, lead.reviewsCount, lead.aiLeadScore, lead.leadTemperature, lead.verificationStatus, lead.leadSource].join(' ').toLowerCase();
}

function ratingLabel(value: number) {
  return value ? value.toFixed(1) : 'Not available';
}

function externalHref(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function LinkValue({ value, label }: { value: string; label?: string }) {
  const href = externalHref(value);
  if (!href) return <>{displayCell('')}</>;
  return (
    <a href={href} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-start gap-1 break-all font-semibold text-primary underline decoration-primary/30 underline-offset-2 hover:text-primary/80">
      <span>{label ?? value}</span>
      <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" />
    </a>
  );
}

function leadQualityLabel(lead: Lead) {
  if (lead.leadTemperature === 'Hot Lead') return 'Hot';
  if (lead.verificationStatus === 'Verified') return 'Verified';
  if (lead.phoneNumber || lead.websiteUrl) return 'Contactable';
  return 'Review';
}

function leadQualityClass(lead: Lead) {
  if (lead.leadTemperature === 'Hot Lead') return 'bg-rose-50 text-rose-700 ring-rose-100 dark:bg-rose-950/30 dark:text-rose-400 dark:ring-rose-900/40';
  if (lead.verificationStatus === 'Verified') return 'bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-400 dark:ring-emerald-900/40';
  if (lead.phoneNumber || lead.websiteUrl) return 'bg-blue-50 text-blue-700 ring-blue-100 dark:bg-blue-950/30 dark:text-blue-400 dark:ring-blue-900/40';
  return 'bg-muted text-muted-foreground ring-border';
}

function emailStatusClass(status: 'done' | 'pending' | 'none') {
  if (status === 'done') return 'bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-400 dark:ring-emerald-900/40';
  if (status === 'pending') return 'bg-amber-50 text-amber-800 ring-amber-100 dark:bg-amber-950/30 dark:text-amber-400 dark:ring-amber-900/40';
  return 'bg-muted text-muted-foreground ring-border';
}

function TableCell({ children, strong = false }: { children: React.ReactNode; strong?: boolean }) {
  return (
    <div className={cx('break-words text-xs leading-5', strong ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
      {children}
    </div>
  );
}

function MetricTile({ label, value, helper }: { label: string; value: string | number; helper: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="text-2xl font-bold tracking-tight text-foreground">{value}</div>
      <div className="mt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1.5 text-xs text-muted-foreground/70">{helper}</div>
    </div>
  );
}

export default function LeadIntelligencePage() {
  const [prompt, setPrompt] = useState('Real Estate');
  const [country, setCountry] = useState('United Kingdom');
  const [postcode, setPostcode] = useState('HA1 1AA');
  const [volume, setVolume] = useState(25);
  const [radiusValue, setRadiusValue] = useState(10);
  const [radiusUnit, setRadiusUnit] = useState<RadiusUnit>('miles');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [result, setResult] = useState<GenerateLeadResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [tableSearch, setTableSearch] = useState('');
  const [quality, setQuality] = useState<LeadQuality>('all');
  const [sortBy, setSortBy] = useState<LeadSort>('score');
  const [minRating, setMinRating] = useState(0);
  const [areaFilter, setAreaFilter] = useState<AreaFilter>('all');
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailBulk, setEmailBulk] = useState(false);
  const [emailTo, setEmailTo] = useState('');
  const [emailTemplate, setEmailTemplate] = useState<EmailTemplateKey>('welcome');
  const [emailSubject, setEmailSubject] = useState(emailTemplates.welcome.subject);
  const [emailBody, setEmailBody] = useState(emailTemplates.welcome.body);
  const [emailStatus, setEmailStatus] = useState('');
  const [emailError, setEmailError] = useState('');
  const [emailSending, setEmailSending] = useState(false);
  const [sentLeadEmails, setSentLeadEmails] = useState<Set<string>>(new Set());
  const postcodeIsAll = isAllPostcode(postcode);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('bdcrm:lead-intelligence:last-search');
      if (!saved) return;
      const inputs = JSON.parse(saved) as { prompt?: unknown; country?: unknown; postcode?: unknown; volume?: unknown; radiusValue?: unknown; radiusUnit?: unknown };
      if (typeof inputs.prompt === 'string') setPrompt(inputs.prompt);
      if (typeof inputs.country === 'string') setCountry(inputs.country);
      if (typeof inputs.postcode === 'string') setPostcode(inputs.postcode);
      if (typeof inputs.volume === 'number') setVolume(inputs.volume);
      if (typeof inputs.radiusValue === 'number') setRadiusValue(inputs.radiusValue);
      if (inputs.radiusUnit === 'km' || inputs.radiusUnit === 'miles') setRadiusUnit(inputs.radiusUnit);
    } catch {
      window.localStorage.removeItem('bdcrm:lead-intelligence:last-search');
    }
  }, []);

  const stats = useMemo(() => {
    const verified = leads.filter((l) => l.verificationStatus === 'Verified').length;
    return {
      total: leads.length,
      verified,
      hot: leads.filter((l) => l.leadTemperature === 'Hot Lead').length,
      duplicatesRemoved: result?.stats.invalidRemoved ?? 0,
      exportReady: leads.filter((l) => l.companyName && (l.phoneNumber || l.websiteUrl || l.googleMapsUrl)).length,
      avgRating: leads.length ? (leads.reduce((sum, l) => sum + (l.googleRating || 0), 0) / leads.length).toFixed(1) : '0.0',
    };
  }, [leads, result]);

  const filteredLeads = useMemo(() => {
    const query = tableSearch.trim().toLowerCase();
    const visible = leads.filter((lead) => {
      const hasWebsite = Boolean(lead.websiteUrl.trim());
      const hasContact = Boolean(lead.phoneNumber.trim() || lead.emailAddress.trim() || hasWebsite);
      const insidePostcodeArea = isInsidePostcodeArea(lead, result?.promptIntent);
      if (Number(minRating) > 0 && Number(lead.googleRating || 0) < Number(minRating)) return false;
      if (areaFilter === 'inside' && !insidePostcodeArea) return false;
      if (areaFilter === 'outside' && insidePostcodeArea) return false;
      if (quality === 'hot' && lead.leadTemperature !== 'Hot Lead') return false;
      if (quality === 'verified' && lead.verificationStatus !== 'Verified') return false;
      if (quality === 'contactable' && !hasContact) return false;
      if (quality === 'website' && !hasWebsite) return false;
      if (!query) return true;
      return searchableText(lead).includes(query);
    });
    return [...visible].sort((a, b) => {
      if (sortBy === 'rating') return Number(b.googleRating || 0) - Number(a.googleRating || 0);
      if (sortBy === 'reviews') return Number(b.reviewsCount || 0) - Number(a.reviewsCount || 0);
      if (sortBy === 'name') return displayCell(a.companyName).localeCompare(displayCell(b.companyName));
      return Number(b.aiLeadScore || 0) - Number(a.aiLeadScore || 0);
    });
  }, [areaFilter, leads, minRating, quality, result, sortBy, tableSearch]);

  const leadEmailCount = useMemo(() => {
    return new Set(filteredLeads.map((l) => l.emailAddress.trim().toLowerCase()).filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))).size;
  }, [filteredLeads]);

  async function generate(more = false) {
    if (more) { setLoadingMore(true); } else { setLoading(true); }
    setError('');
    if (!more) { setLeads([]); setResult(null); setSentLeadEmails(new Set()); }
    window.localStorage.setItem('bdcrm:lead-intelligence:last-search', JSON.stringify({ prompt, country, postcode, volume, radiusValue, radiusUnit }));
    try {
      const excludedLeadKeys = more ? [...new Set(leads.flatMap(leadExcludeKeys))] : undefined;
      const pageOffset = more ? Math.max(1, Math.ceil(leads.length / 10)) : 0;
      const response = await fetch('/api/lead-intelligence/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, country, postcode, volume, radiusValue, radiusUnit, excludedLeadKeys, pageOffset, requireCompleteData: false }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Lead generation failed.');
      setResult(data as GenerateLeadResponse);
      setLeads((current) => {
        if (!more) return (data as GenerateLeadResponse).leads;
        const seen = new Set(current.flatMap(leadExcludeKeys));
        const newLeads = (data as GenerateLeadResponse).leads.filter((lead) => !leadExcludeKeys(lead).some((key) => seen.has(key)));
        if (!newLeads.length) { setError('No new unique leads found. Try a larger lead count, wider radius, or a different postcode/prompt.'); return current; }
        return [...current, ...newLeads];
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Lead generation failed.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }

  function applyEmailTemplate(template: EmailTemplateKey) {
    setEmailTemplate(template);
    setEmailSubject(emailTemplates[template].subject);
    setEmailBody(emailTemplates[template].body);
  }

  async function sendEmailDraft() {
    setEmailSending(true);
    setEmailStatus('');
    setEmailError('');
    try {
      const emailArgs = { subject: emailSubject, body: emailBody, leads: filteredLeads, bulk: emailBulk, attachCsv: !emailBulk, ...(emailBulk ? {} : { to: emailTo }) };
      const data = await sendEmailWithAttachment(emailArgs);
      if (emailBulk) {
        setSentLeadEmails((current) => {
          const next = new Set(current);
          (data.sentEmails ?? []).forEach((email) => next.add(email.toLowerCase()));
          return next;
        });
      }
      setEmailStatus(emailBulk ? `Bulk email sent to ${data.sent ?? 0} lead email${(data.sent ?? 0) === 1 ? '' : 's'}.` : 'Email sent successfully with CSV attachment.');
    } catch (caught) {
      setEmailStatus('');
      setEmailError(caught instanceof Error ? caught.message : 'Email sending failed. Please try again.');
    } finally {
      setEmailSending(false);
    }
  }

  return (
    <div className="p-6 space-y-5 max-w-[1600px]">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Lead Intelligence
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Generate verified business leads by postcode, country, and business type</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-semibold text-primary">
          <ShieldCheck className="h-3.5 w-3.5" />
          Real-time · Google Places
        </div>
      </div>

      {/* Search Panel */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="grid gap-0 lg:grid-cols-[0.9fr_1.1fr]">
          {/* Left — stats */}
          <div className="p-6 border-r border-border">
            <div className="grid gap-3 sm:grid-cols-2">
              <MetricTile label="Generated" value={stats.total} helper="Total rows collected" />
              <MetricTile label="Hot Leads" value={stats.hot} helper="Highest intent prospects" />
              <MetricTile label="Export Ready" value={stats.exportReady} helper="Has usable contact signals" />
              <MetricTile label="Avg Rating" value={stats.avgRating} helper="Google / SERP rating" />
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {sourceStatusItems.map(([label, value, Icon]) => (
                <div key={String(label)} className="flex items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2.5 shadow-sm">
                  <div className="grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-foreground shadow-sm flex-shrink-0">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase text-muted-foreground">{label}</div>
                    <div className="text-xs font-semibold text-foreground truncate">
                      {label === 'Location locked'
                        ? `${postcodeIsAll ? 'All postcodes' : postcode.toUpperCase()}, ${country}${postcodeIsAll ? '' : ` (${radiusValue} ${radiusUnit})`}`
                        : label === 'Bulk mode'
                        ? `${volume} rows`
                        : value}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right — form */}
          <div className="bg-muted/20 p-6">
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <FieldLabel>Business prompt</FieldLabel>
                  <div className="relative">
                    <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                    <textarea
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      className={cx(promptClass(), 'pl-10')}
                      placeholder="Salon, real estate, restaurant owners — or a full sentence like luxury salons near London with owner contact details"
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel>Country</FieldLabel>
                  <select
                    value={country}
                    onChange={(e) => {
                      const c = e.target.value;
                      setCountry(c);
                      setRadiusUnit(c === 'United Kingdom' || c === 'United States' || c === 'Canada' ? 'miles' : 'km');
                    }}
                    className={inputClass()}
                  >
                    {countries.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div>
                  <FieldLabel>Postcode {country === 'United Kingdom' && <span className="ml-1 text-[10px] font-normal normal-case text-muted-foreground">or type "All" for all UK cities</span>}</FieldLabel>
                  <div className="grid grid-cols-[1fr_70px] gap-2">
                    <input value={postcode} onChange={(e) => setPostcode(e.target.value.toUpperCase())} className={inputClass()} placeholder={countryPostcodePlaceholder[country] ?? 'Postcode or All'} />
                    <button
                      type="button"
                      onClick={() => setPostcode('All')}
                      className={cx('h-11 rounded-lg border px-3 text-sm font-semibold shadow-sm transition hover:-translate-y-0.5', postcodeIsAll ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background text-foreground hover:border-primary hover:bg-primary/5')}
                    >
                      All
                    </button>
                  </div>
                </div>

                <div>
                  <FieldLabel>Lead count</FieldLabel>
                  <select value={volume} onChange={(e) => setVolume(Number(e.target.value))} className={inputClass()}>
                    {[25, 50, 100, 250, 500].map((v) => <option key={v} value={v}>{v} leads</option>)}
                  </select>
                </div>

                <div>
                  <FieldLabel>Distance radius</FieldLabel>
                  <div className="grid grid-cols-[1fr_100px] gap-2">
                    <div className="relative">
                      <Ruler className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                      <input
                        type="number" min={1} max={1000} value={radiusValue} disabled={postcodeIsAll}
                        onChange={(e) => setRadiusValue(Math.max(1, Number(e.target.value) || 1))}
                        className={cx(inputClass(), 'pl-10', postcodeIsAll && 'opacity-50')}
                      />
                    </div>
                    <select value={radiusUnit} disabled={postcodeIsAll} onChange={(e) => setRadiusUnit(e.target.value as RadiusUnit)} className={cx(inputClass(), postcodeIsAll && 'opacity-50')}>
                      <option value="km">km</option>
                      <option value="miles">miles</option>
                    </select>
                  </div>
                </div>
              </div>

              <button
                onClick={() => generate(false)}
                disabled={loading || prompt.trim().length < 1 || country.trim().length < 2 || (postcode.trim().length < 3 && !postcodeIsAll)}
                className="mt-5 h-11 w-full rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-lg transition hover:-translate-y-0.5 hover:opacity-90 hover:shadow-xl disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? <Loader2 className="mr-2 inline h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 inline h-4 w-4" />}
                Generate Real-Time Leads
              </button>
            </div>

            {error && (
              <div className="mt-3 rounded-lg border border-destructive/20 bg-destructive/5 p-3.5 text-sm text-destructive">
                {error}
              </div>
            )}
            {loading && (
              <div className="mt-3 rounded-lg border border-border bg-card p-4">
                <div className="flex items-center justify-between text-xs font-semibold uppercase text-muted-foreground">
                  <span>Generating verified leads</span>
                  <span>{volume} requested</span>
                </div>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full w-2/3 animate-pulse rounded-full bg-primary" />
                </div>
                <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock3 className="h-3.5 w-3.5" />
                  {postcodeIsAll ? `Fetching live listings across ${country}, then removing duplicates.` : `Fetching live listings within ${radiusValue} ${radiusUnit}, then removing duplicates.`}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">Generated Leads</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" />
              {result ? `${result.promptIntent.industry} near ${isAllPostcode(result.promptIntent.postcode) ? 'All postcodes' : result.promptIntent.postcode}, ${result.promptIntent.country}` : 'Generate leads to see results here.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => { setLeads([]); setResult(null); setSentLeadEmails(new Set()); }} disabled={!leads.length} className={cx(actionButtonBase, 'border border-rose-100 bg-white text-rose-700 ring-rose-100 hover:bg-rose-50 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/40 dark:ring-rose-900/40')}>
              <Trash2 className="h-3.5 w-3.5" />Clear
            </button>
            <button onClick={() => generate(true)} disabled={!leads.length || loading || loadingMore} className={cx(actionButtonBase, 'border border-amber-100 bg-amber-50 text-amber-800 ring-amber-100 hover:bg-amber-100 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/40 dark:ring-amber-900/40')}>
              {loadingMore ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              {loadingMore ? 'Generating...' : 'More Leads'}
            </button>
            <button onClick={() => exportLeads(filteredLeads, 'csv')} disabled={!filteredLeads.length} className={cx(actionButtonBase, 'border border-blue-100 bg-blue-50 text-blue-800 ring-blue-100 hover:bg-blue-100 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/40 dark:ring-blue-900/40')}>
              <Download className="h-3.5 w-3.5" />CSV
            </button>
            <button onClick={() => exportLeads(filteredLeads, 'xlsx')} disabled={!filteredLeads.length} className={cx(actionButtonBase, 'bg-primary text-primary-foreground ring-primary/60 hover:opacity-90')}>
              <FileSpreadsheet className="h-3.5 w-3.5" />Excel
            </button>
            <button onClick={() => { setEmailBulk(false); setEmailOpen(true); setEmailStatus(''); setEmailError(''); }} disabled={!filteredLeads.length} className={cx(actionButtonBase, 'bg-emerald-600 text-white ring-emerald-500 hover:bg-emerald-700')}>
              <Mail className="h-3.5 w-3.5" />Send Email
            </button>
            <button onClick={() => { setEmailBulk(true); setEmailOpen(true); setEmailStatus(''); setEmailError(''); applyEmailTemplate('welcome'); }} disabled={!leadEmailCount} className={cx(actionButtonBase, 'bg-indigo-600 text-white ring-indigo-500 hover:bg-indigo-700')}>
              <Mail className="h-3.5 w-3.5" />Bulk Mail
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-4 grid gap-2 rounded-xl border border-border bg-muted/30 p-3 xl:grid-cols-[1fr_auto_auto_auto_auto] xl:items-center">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <input
              value={tableSearch}
              onChange={(e) => setTableSearch(e.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-card pl-9 pr-4 text-sm font-medium shadow-sm outline-none transition hover:border-border focus:border-primary focus:ring-2 focus:ring-primary/20"
              placeholder="Search by name, area, postcode, phone, website..."
            />
          </div>
          {[
            <select key="q" value={quality} onChange={(e) => setQuality(e.target.value as LeadQuality)} className="h-10 rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground shadow-sm outline-none">
              <option value="all">All quality</option>
              <option value="hot">Hot leads</option>
              <option value="verified">Verified only</option>
              <option value="contactable">Contactable</option>
              <option value="website">Has website</option>
            </select>,
            <select key="a" value={areaFilter} disabled={postcodeIsAll} onChange={(e) => setAreaFilter(e.target.value as AreaFilter)} className={cx('h-10 rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground shadow-sm outline-none', postcodeIsAll && 'opacity-50')}>
              <option value="all">All areas</option>
              <option value="inside">Inside postcode</option>
              <option value="outside">Outside postcode</option>
            </select>,
            <select key="s" value={sortBy} onChange={(e) => setSortBy(e.target.value as LeadSort)} className="h-10 rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground shadow-sm outline-none">
              <option value="score">Sort by score</option>
              <option value="rating">Sort by rating</option>
              <option value="reviews">Sort by reviews</option>
              <option value="name">Sort by name</option>
            </select>,
            <select key="r" value={minRating} onChange={(e) => setMinRating(Number(e.target.value))} className="h-10 rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground shadow-sm outline-none">
              <option value={0}>Any rating</option>
              <option value={3}>3.0+ rating</option>
              <option value={4}>4.0+ rating</option>
              <option value={4.5}>4.5+ rating</option>
            </select>,
          ]}
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-muted-foreground">
            <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
            {filteredLeads.length} / {leads.length} rows
          </div>
        </div>

        {/* Table */}
        <div className="mt-4 hidden overflow-hidden rounded-xl border border-border bg-card shadow-sm md:block">
          <div className="overflow-auto">
            <div className="max-h-[640px] min-w-[2400px]">
              <div className="sticky top-0 z-10 grid grid-cols-[80px_200px_90px_120px_130px_160px_280px_110px_160px_110px_160px_200px_200px_220px_100px] border-b border-border bg-muted/80 text-xs font-semibold uppercase tracking-wide text-muted-foreground backdrop-blur">
                {['Serial', 'Name', 'Score', 'Quality', 'Source', 'Area', 'Address', 'Distance', 'Official Email', 'Email Status', 'Contact Number', 'LinkedIn URL', 'Website', 'Google Maps URL', 'Google Rating'].map((heading) => (
                  <div key={heading} className="border-r border-border/50 px-3 py-3 last:border-r-0">{heading}</div>
                ))}
              </div>
              {!filteredLeads.length && (
                <div className="grid place-items-center px-4 py-16 text-center text-sm text-muted-foreground">
                  {leads.length ? 'No rows match your search.' : 'Enter a prompt, country, and postcode, then click Generate.'}
                </div>
              )}
              {filteredLeads.map((lead, index) => {
                const email = lead.emailAddress.trim().toLowerCase();
                const mailStatus = !email ? 'none' : sentLeadEmails.has(email) ? 'done' : 'pending';
                return (
                  <div key={lead.id} className="grid grid-cols-[80px_200px_90px_120px_130px_160px_280px_110px_160px_110px_160px_200px_200px_220px_100px] border-b border-border/50 text-sm even:bg-muted/20 hover:bg-primary/5 transition-colors">
                    {[
                      { value: index + 1, strong: true },
                      { value: displayCell(lead.companyName), strong: true },
                      { value: <span className="inline-flex items-center gap-1"><TrendingUp className="h-3 w-3 text-primary" />{lead.aiLeadScore}</span>, strong: true },
                      { value: <span className={cx('rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1', leadQualityClass(lead))}>{leadQualityLabel(lead)}</span>, strong: true },
                      { value: displayCell(lead.leadSource) },
                      { value: displayCell(leadArea(lead)) },
                      { value: displayCell(lead.location) },
                      { value: distanceLabel(lead, radiusUnit) },
                      { value: displayCell(lead.emailAddress) },
                      { value: <span className={cx('rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1', emailStatusClass(mailStatus))}>{mailStatus === 'done' ? 'Done' : mailStatus === 'pending' ? 'Pending' : 'No email'}</span>, strong: true },
                      { value: lead.phoneNumber ? <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3 text-emerald-600" />{lead.phoneNumber}</span> : displayCell(''), strong: true },
                      { value: <LinkValue value={lead.linkedInUrl} /> },
                      { value: <LinkValue value={lead.websiteUrl} /> },
                      { value: <LinkValue value={lead.googleMapsUrl} {...(lead.googleMapsUrl ? { label: 'Open map' } : {})} /> },
                      { value: ratingLabel(lead.googleRating), strong: true },
                    ].map((cell, cellIndex) => (
                      <div key={`${lead.id}_${cellIndex}`} className="border-r border-border/50 px-3 py-3 last:border-r-0">
                        <TableCell {...(cell.strong ? { strong: true } : {})}>{cell.value}</TableCell>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Mobile cards */}
        <div className="mt-4 grid gap-3 md:hidden">
          {!filteredLeads.length && (
            <div className="rounded-lg border border-border bg-card px-4 py-12 text-center text-sm text-muted-foreground">
              {leads.length ? 'No rows match your search.' : 'Enter a prompt, country, and postcode, then click Generate.'}
            </div>
          )}
          {filteredLeads.map((lead, index) => (
            <article key={lead.id} className="rounded-lg border border-border bg-card p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase text-muted-foreground">#{index + 1}</div>
                  <h3 className="mt-1 text-sm font-semibold text-foreground">{displayCell(lead.companyName)}</h3>
                </div>
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950/30 dark:text-amber-400">{ratingLabel(lead.googleRating)}</span>
              </div>
              <div className="mt-3 divide-y divide-border">
                {[
                  ['Address', displayCell(lead.location)],
                  ['Distance', distanceLabel(lead, radiusUnit)],
                  ['Email', displayCell(lead.emailAddress)],
                  ['Phone', lead.phoneNumber || 'Not available'],
                  ['Website', <LinkValue key="w" value={lead.websiteUrl} />],
                  ['Maps', <LinkValue key="m" value={lead.googleMapsUrl} {...(lead.googleMapsUrl ? { label: 'Open map' } : {})} />],
                ].map(([label, value]) => (
                  <div key={String(label)} className="grid grid-cols-[100px_1fr] gap-3 py-2">
                    <div className="text-[10px] font-bold uppercase text-muted-foreground">{label}</div>
                    <div className="text-xs text-foreground">{value}</div>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Email dialog */}
      {emailOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 px-4">
          <div className="w-full max-w-2xl rounded-xl bg-card border border-border shadow-2xl">
            <div className="border-b border-border px-5 py-4 text-sm font-semibold text-foreground">
              {emailBulk ? 'Send Bulk Welcome Email' : 'Select Email Template'}
            </div>
            <div className="space-y-4 p-5">
              {emailBulk ? (
                <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-2.5 text-sm text-primary">
                  Recipients: {leadEmailCount} generated lead email{leadEmailCount === 1 ? '' : 's'}. Each lead receives a separate email.
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-[120px_1fr] md:items-center">
                  <label className="text-sm font-medium text-muted-foreground">To:</label>
                  <input value={emailTo} onChange={(e) => setEmailTo(e.target.value)} className={inputClass()} placeholder="client@example.com" />
                </div>
              )}
              <div className="grid gap-3 md:grid-cols-[120px_1fr] md:items-center">
                <label className="text-sm font-medium text-muted-foreground">Template:</label>
                <select value={emailTemplate} onChange={(e) => applyEmailTemplate(e.target.value as EmailTemplateKey)} className={inputClass()}>
                  {Object.entries(emailTemplates).map(([key, t]) => <option key={key} value={key}>{t.label}</option>)}
                </select>
              </div>
              <div className="grid gap-3 md:grid-cols-[120px_1fr] md:items-center">
                <label className="text-sm font-medium text-muted-foreground">Subject:</label>
                <input value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} className={inputClass()} />
              </div>
              <textarea value={emailBody} onChange={(e) => setEmailBody(e.target.value)} className="h-40 w-full resize-y rounded-lg border border-input bg-background p-4 text-sm font-medium leading-6 text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
              <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                {emailBulk ? 'Attachment: none for bulk welcome emails' : `Attachment: mytsl-crm-leads.csv (${filteredLeads.length} rows)`}
              </div>
              {emailStatus && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900/40">{emailStatus}</div>}
              {emailError && <div className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive">{emailError}</div>}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  onClick={sendEmailDraft}
                  disabled={emailSending || !filteredLeads.length || !emailSubject.trim() || !emailBody.trim() || (emailBulk ? !leadEmailCount : !emailTo.trim())}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 hover:bg-emerald-700 transition"
                >
                  {emailSending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {emailSending ? 'Sending...' : emailBulk ? 'Send Bulk Email' : 'Send Email'}
                </button>
                <button onClick={() => { setEmailOpen(false); setEmailBulk(false); setEmailError(''); }} disabled={emailSending} className="rounded-lg bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground hover:opacity-90 transition">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
