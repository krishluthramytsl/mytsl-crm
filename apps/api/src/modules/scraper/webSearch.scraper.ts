import axios from 'axios';
import * as cheerio from 'cheerio';

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  domain: string;
}

export interface WebScrapeData {
  sourceUrl: string;
  domain: string;
  companyName?: string;
  email?: string;
  phone?: string;
  address?: string;
  description?: string;
  linkedIn?: string;
  status: 'scraped' | 'failed';
  errorMessage?: string;
}

const EMAIL_RE    = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g;
const PHONE_RE    = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}/g;
const LINKEDIN_RE = /https?:\/\/(?:www\.)?linkedin\.com\/(?:company|in)\/[^\s"'<>\\),]+/g;

const JUNK_EMAIL_PATTERNS = ['example', 'sentry', 'wixpress', 'schema.org', 'wordpress.org', 'dummy', 'test@', 'noreply'];
const IMAGE_EXT_RE = /\.(png|jpe?g|gif|webp|svg|css|js|ico|pdf)$/i;

function extractDomain(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; }
}

function isValidUrl(url: string): boolean {
  try { const u = new URL(url); return u.protocol === 'http:' || u.protocol === 'https:'; } catch { return false; }
}

function cleanDdgUrl(raw: string): string {
  try {
    const href = raw.startsWith('//') ? 'https:' + raw : raw;
    const u = new URL(href);
    if (u.hostname.includes('duckduckgo.com')) {
      return decodeURIComponent(u.searchParams.get('uddg') ?? u.searchParams.get('u') ?? raw);
    }
    return href;
  } catch { return raw; }
}

function cleanEmails(raw: string[]): string[] {
  return [...new Set(raw)].filter(e =>
    !IMAGE_EXT_RE.test(e) &&
    !JUNK_EMAIL_PATTERNS.some(p => e.toLowerCase().includes(p))
  );
}

function cleanPhones(raw: string[]): string[] {
  return [...new Set(raw)].filter(p => p.replace(/\D/g, '').length >= 7);
}

// ─── DuckDuckGo HTML search (free, no API key) ────────────────────────────────
// Uses POST to html.duckduckgo.com — more reliable than GET for server-side requests

const DDG_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-GB,en;q=0.9',
  'Accept-Encoding': 'gzip, deflate, br',
  'Content-Type': 'application/x-www-form-urlencoded',
  'Origin': 'https://duckduckgo.com',
  'Referer': 'https://duckduckgo.com/',
  'Cache-Control': 'no-cache',
  'Pragma': 'no-cache',
};

function parseDdgHtml(html: string, maxResults: number): SearchResult[] {
  const $ = cheerio.load(html);
  const results: SearchResult[] = [];

  // Try multiple selector strategies — DDG changes their markup occasionally
  const selectors = [
    '.result:not(.result--ad):not(.result--more):not(.result--news)',
    '.results_links_deep',
    '[data-testid="result"]',
  ];

  for (const sel of selectors) {
    $(sel).each((_, el) => {
      if (results.length >= maxResults) return false;

      // Title + URL: try several anchor classes
      const anchor =
        $(el).find('a.result__a, a[data-testid="result-title-a"], h2 a').first();
      const title = anchor.text().trim();

      const rawUrl =
        anchor.attr('href') ??
        $(el).find('.result__url, [data-testid="result-extras-url-link"]').first().attr('href') ??
        '';

      const snippet =
        $(el).find('.result__snippet, [data-testid="result-snippet"]').first().text().trim();

      const url = cleanDdgUrl(rawUrl);
      if (title && url && isValidUrl(url) && !results.find(r => r.url === url)) {
        results.push({ title, url, snippet, domain: extractDomain(url) });
      }
    });
    if (results.length > 0) break; // stop once one strategy works
  }

  return results;
}

export async function searchDuckDuckGo(query: string, maxResults = 15): Promise<SearchResult[]> {
  const body = new URLSearchParams({ q: query, b: '', kl: 'en-gb', kp: '-2', s: '0' }).toString();

  let html: string;
  try {
    // Prefer POST — DDG is much less likely to show CAPTCHA this way
    const { data } = await axios.post('https://html.duckduckgo.com/html/', body, {
      headers: DDG_HEADERS,
      timeout: 20_000,
    });
    html = data as string;
  } catch {
    // Fallback to GET
    const { data } = await axios.get('https://html.duckduckgo.com/html/', {
      params: { q: query },
      headers: { ...DDG_HEADERS, 'Content-Type': undefined },
      timeout: 20_000,
    });
    html = data as string;
  }

  const results = parseDdgHtml(html, maxResults);

  // If DDG blocked us, html will contain "CAPTCHA" or be near-empty
  if (results.length === 0 && html.toLowerCase().includes('captcha')) {
    throw new Error('DuckDuckGo rate-limited this server. Try again in a few minutes, or paste URLs manually below.');
  }

  return results;
}

// ─── Deep site scraper ────────────────────────────────────────────────────────

async function fetchHtml(url: string): Promise<string> {
  const { data } = await axios.get(url, {
    timeout: 10_000,
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BDCRMBot/1.0)' },
    maxRedirects: 3,
    responseType: 'text',
  });
  return data as string;
}

function extractFromSchemaOrg(html: string): { address?: string; phone?: string; email?: string } {
  const out: { address?: string; phone?: string; email?: string } = {};
  const matches = html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) ?? [];
  for (const block of matches) {
    try {
      const inner = block.replace(/<\/?script[^>]*>/gi, '');
      const schema = JSON.parse(inner);
      const entries = Array.isArray(schema) ? schema : schema['@graph'] ? schema['@graph'] : [schema];
      for (const entry of entries) {
        if (!out.phone && entry.telephone) out.phone = entry.telephone;
        if (!out.email && entry.email) out.email = entry.email;
        if (!out.address && entry.address) {
          const a = entry.address;
          out.address = [a.streetAddress, a.addressLocality, a.postalCode, a.addressCountry]
            .filter(Boolean).join(', ');
        }
        if (out.phone && out.email && out.address) break;
      }
    } catch { /* ignore bad JSON */ }
    if (out.phone && out.email && out.address) break;
  }
  return out;
}

export async function scrapeUrl(url: string): Promise<WebScrapeData> {
  const domain = extractDomain(url);
  const normalized = url.startsWith('http') ? url : `https://${url}`;
  const result: WebScrapeData = { sourceUrl: url, domain, status: 'scraped' };

  try {
    const html = await fetchHtml(normalized);
    const $ = cheerio.load(html);
    const base = new URL(normalized);

    // ── Company name ──
    result.companyName =
      ($('meta[property="og:site_name"]').attr('content') || '').trim() ||
      ($('meta[name="application-name"]').attr('content') || '').trim() ||
      $('h1').first().text().trim().slice(0, 120) ||
      ($('title').text().split(/[|\-–·]/)[0] || '').trim().slice(0, 120) ||
      domain;

    // ── Description ──
    const desc =
      ($('meta[property="og:description"]').attr('content') || '').trim() ||
      ($('meta[name="description"]').attr('content') || '').trim();
    if (desc) result.description = desc.slice(0, 400);

    // ── Schema.org structured data ──
    const schemaData = extractFromSchemaOrg(html);
    if (schemaData.phone) result.phone = schemaData.phone;
    if (schemaData.email) result.email = schemaData.email;
    if (schemaData.address) result.address = schemaData.address;

    // ── Raw text extraction ──
    const bodyText = $('body').text();

    if (!result.email) {
      result.email = cleanEmails(bodyText.match(EMAIL_RE) ?? [])[0];
    }
    if (!result.phone) {
      result.phone = cleanPhones(bodyText.match(PHONE_RE) ?? [])[0];
    }

    // ── LinkedIn ──
    const linkedIns = [...new Set((html.match(LINKEDIN_RE) ?? []))]
      .map(l => l.replace(/[.,;)]+$/, ''))
      .filter(l => !/shareArticle|feed|pulse|learning/i.test(l));
    result.linkedIn = linkedIns[0];

    // ── Contact page fallback ──
    if (!result.email || !result.phone) {
      let contactHref: string | undefined;
      $('a[href]').each((_, el) => {
        if (contactHref) return false;
        const href = $(el).attr('href') ?? '';
        const txt  = $(el).text().toLowerCase();
        if (txt.includes('contact') || href.toLowerCase().includes('contact')) {
          contactHref = href.startsWith('http') ? href
            : `${base.origin}${href.startsWith('/') ? '' : '/'}${href}`;
        }
      });

      if (contactHref && contactHref !== normalized && isValidUrl(contactHref)) {
        try {
          await new Promise(r => setTimeout(r, 700));
          const cHtml = await fetchHtml(contactHref);
          const $c = cheerio.load(cHtml);
          const cText = $c('body').text();
          if (!result.email) result.email = cleanEmails(cText.match(EMAIL_RE) ?? [])[0];
          if (!result.phone) result.phone = cleanPhones(cText.match(PHONE_RE) ?? [])[0];
          if (!result.linkedIn) {
            result.linkedIn = [...new Set((cHtml.match(LINKEDIN_RE) ?? []))]
              .map(l => l.replace(/[.,;)]+$/, ''))[0];
          }
          if (!result.address) {
            const schemaFallback = extractFromSchemaOrg(cHtml);
            if (schemaFallback.address) result.address = schemaFallback.address;
          }
        } catch { /* contact page unreachable — skip */ }
      }
    }

  } catch (err: any) {
    result.status = 'failed';
    result.errorMessage = (err.message ?? 'Scrape failed').slice(0, 200);
  }

  return result;
}

// Scrape multiple URLs with concurrency cap
export async function scrapeUrls(urls: string[], concurrency = 4): Promise<WebScrapeData[]> {
  const results: WebScrapeData[] = [];
  for (let i = 0; i < urls.length; i += concurrency) {
    const batch = urls.slice(i, i + concurrency);
    const settled = await Promise.allSettled(batch.map(u => scrapeUrl(u)));
    for (const s of settled) {
      if (s.status === 'fulfilled') results.push(s.value);
      else results.push({ sourceUrl: '', domain: '', status: 'failed', errorMessage: String(s.reason) });
    }
  }
  return results;
}
