import axios from 'axios';
import * as cheerio from 'cheerio';

interface ScrapedContact {
  emails: string[];
  phones: string[];
  contactPage?: string;
}

const EMAIL_RE = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g;
const PHONE_RE = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;

function cleanEmails(emails: string[]): string[] {
  return [...new Set(emails)].filter(
    (e) => !e.includes('example') && !e.includes('test') && !e.endsWith('.png') && !e.endsWith('.jpg')
  );
}

async function fetchPage(url: string): Promise<string> {
  const response = await axios.get(url, {
    timeout: 10000,
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BDCRMBot/1.0; +https://bdcrm.com/bot)' },
    maxRedirects: 3,
  });
  return response.data as string;
}

export async function scrapeWebsite(url: string): Promise<ScrapedContact> {
  const normalized = url.startsWith('http') ? url : `https://${url}`;
  const base = new URL(normalized);

  const emails: string[] = [];
  const phones: string[] = [];
  let contactPage: string | undefined;

  // Scrape main page
  try {
    const html = await fetchPage(normalized);
    const $ = cheerio.load(html);

    const text = $('body').text();
    const rawEmails = text.match(EMAIL_RE) ?? [];
    emails.push(...rawEmails);

    const rawPhones = text.match(PHONE_RE) ?? [];
    phones.push(...rawPhones);

    // Find contact page link
    $('a[href]').each((_, el) => {
      const href = $(el).attr('href') ?? '';
      const text = $(el).text().toLowerCase();
      if (text.includes('contact') || href.includes('contact')) {
        const full = href.startsWith('http') ? href : `${base.origin}${href.startsWith('/') ? '' : '/'}${href}`;
        contactPage = full;
        return false; // break
      }
    });

    // Also scrape contact page if found
    if (contactPage && contactPage !== normalized) {
      await new Promise((r) => setTimeout(r, 2000));
      const contactHtml = await fetchPage(contactPage);
      const $c = cheerio.load(contactHtml);
      const contactText = $c('body').text();
      emails.push(...(contactText.match(EMAIL_RE) ?? []));
      phones.push(...(contactText.match(PHONE_RE) ?? []));
    }
  } catch { /* page not reachable */ }

  return {
    emails: cleanEmails(emails).slice(0, 5),
    phones: [...new Set(phones)].slice(0, 3),
    contactPage,
  };
}
