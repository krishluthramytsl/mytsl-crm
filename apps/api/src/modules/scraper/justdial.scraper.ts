import axios from 'axios';
import * as cheerio from 'cheerio';
import { prisma } from '@bd-crm/database';
import { logger } from '../../lib/logger';

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.5',
};

interface JustdialBusiness {
  name: string;
  phone?: string;
  address?: string;
  category?: string;
  rating?: string;
}

async function scrapeJustdialPage(keyword: string, city: string, page: number): Promise<JustdialBusiness[]> {
  const slug = keyword.toLowerCase().replace(/\s+/g, '-');
  const citySlug = city.toLowerCase().replace(/\s+/g, '-');
  const url = page === 1
    ? `https://www.justdial.com/${city}/${slug}`
    : `https://www.justdial.com/${city}/${slug}/page-${page}`;

  const { data: html } = await axios.get(url, { headers: HEADERS, timeout: 15000 });
  const $ = cheerio.load(html);
  const businesses: JustdialBusiness[] = [];

  // Justdial wraps listings in script tags as JSON — try both approaches
  // Approach 1: JSON in script tags
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const json = JSON.parse($(el).html() ?? '');
      const items = Array.isArray(json) ? json : json['@graph'] ?? [json];
      for (const item of items) {
        if (item['@type'] === 'LocalBusiness' || item['@type'] === 'Organization') {
          businesses.push({
            name: item.name,
            phone: item.telephone,
            address: item.address?.streetAddress ?? item.address,
            category: item['@type'],
            rating: item.aggregateRating?.ratingValue?.toString(),
          });
        }
      }
    } catch { /* not valid JSON */ }
  });

  // Approach 2: HTML selectors (fallback)
  if (businesses.length === 0) {
    $('.resultbox_info, .store-details, li[data-ot="RS"]').each((_, el) => {
      const name = $(el).find('.fn, .store-name, h2').first().text().trim();
      const phone = $(el).find('.tel, .mobilesv, .callnow').first().text().trim().replace(/\D/g, '');
      const address = $(el).find('.address-info, .adr').first().text().trim();
      if (name) businesses.push({ name, phone: phone || undefined, address: address || undefined });
    });
  }

  return businesses;
}

export async function runJustdialScrape(
  jobId: string,
  tenantId: string,
  keyword: string,
  city: string,
  maxResults: number
): Promise<void> {
  await prisma.scraperJob.update({ where: { id: jobId }, data: { status: 'running' } });

  try {
    const allBusinesses: JustdialBusiness[] = [];
    let page = 1;

    while (allBusinesses.length < maxResults && page <= 5) {
      const batch = await scrapeJustdialPage(keyword, city, page);
      if (batch.length === 0) break;
      allBusinesses.push(...batch);
      page++;
      await new Promise((r) => setTimeout(r, 2500 + Math.random() * 1500));
    }

    const toImport = allBusinesses.slice(0, maxResults);
    let imported = 0;

    for (const b of toImport) {
      try {
        await prisma.lead.create({
          data: {
            tenantId,
            firstName: b.name.split(' ')[0] ?? b.name,
            lastName: b.name.split(' ').slice(1).join(' ') || '.',
            company: b.name,
            phone: b.phone,
            location: city,
            source: 'scraper',
            notes: `Justdial: "${keyword}" in ${city}${b.rating ? ` · Rating: ${b.rating}` : ''}${b.address ? ` · ${b.address}` : ''}`,
          },
        });
        imported++;
      } catch { /* skip */ }
    }

    await prisma.scraperJob.update({
      where: { id: jobId },
      data: { status: 'completed', totalFound: toImport.length, imported, completedAt: new Date() },
    });
    logger.info(`Justdial scrape done: ${imported} imported`);
  } catch (err: any) {
    logger.error('Justdial scrape failed', { error: err.message });
    await prisma.scraperJob.update({
      where: { id: jobId },
      data: { status: 'failed', error: err.message, completedAt: new Date() },
    });
  }
}
