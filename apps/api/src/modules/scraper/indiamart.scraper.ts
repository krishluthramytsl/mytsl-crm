import axios from 'axios';
import * as cheerio from 'cheerio';
import { prisma } from '@bd-crm/database';
import { logger } from '../../lib/logger';

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
};

interface IndiaMArtBusiness {
  name: string;
  company?: string;
  phone?: string;
  location?: string;
  category?: string;
}

async function scrapeIndiaMArtPage(keyword: string, page: number): Promise<IndiaMArtBusiness[]> {
  const slug = keyword.toLowerCase().replace(/\s+/g, '-');
  const url = `https://dir.indiamart.com/search.mp?ss=${encodeURIComponent(keyword)}&page=${page}`;

  const { data: html } = await axios.get(url, { headers: HEADERS, timeout: 15000 });
  const $ = cheerio.load(html);
  const businesses: IndiaMArtBusiness[] = [];

  // IndiaMart listing cards
  $('.unit-box, .brd-box, [class*="supplier"]').each((_, el) => {
    const company = $(el).find('.lcname, .companyname, h2, h3').first().text().trim();
    const location = $(el).find('.locationValue, .loc, .city').first().text().trim();
    const category = $(el).find('.catname, .prod-name').first().text().trim();
    const phone = $(el).find('[href^="tel:"]').first().attr('href')?.replace('tel:', '');

    if (company) {
      businesses.push({ name: company, company, phone, location, category });
    }
  });

  // Fallback: JSON-LD
  if (businesses.length === 0) {
    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        const json = JSON.parse($(el).html() ?? '');
        const items = Array.isArray(json) ? json : [json];
        for (const item of items) {
          if (item.name) businesses.push({ name: item.name, company: item.name, location: item.address?.addressLocality });
        }
      } catch { /* skip */ }
    });
  }

  return businesses;
}

export async function runIndiaMArtScrape(
  jobId: string,
  tenantId: string,
  keyword: string,
  maxResults: number
): Promise<void> {
  await prisma.scraperJob.update({ where: { id: jobId }, data: { status: 'running' } });

  try {
    const allBusinesses: IndiaMArtBusiness[] = [];
    let page = 1;

    while (allBusinesses.length < maxResults && page <= 5) {
      const batch = await scrapeIndiaMArtPage(keyword, page);
      if (batch.length === 0) break;
      allBusinesses.push(...batch);
      page++;
      await new Promise((r) => setTimeout(r, 2000 + Math.random() * 1000));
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
            company: b.company ?? b.name,
            phone: b.phone,
            location: b.location,
            source: 'scraper',
            industry: b.category,
            notes: `IndiaMart: "${keyword}"${b.category ? ` · ${b.category}` : ''}`,
          },
        });
        imported++;
      } catch { /* skip */ }
    }

    await prisma.scraperJob.update({
      where: { id: jobId },
      data: { status: 'completed', totalFound: toImport.length, imported, completedAt: new Date() },
    });
    logger.info(`IndiaMart scrape done: ${imported} imported`);
  } catch (err: any) {
    logger.error('IndiaMart scrape failed', { error: err.message });
    await prisma.scraperJob.update({
      where: { id: jobId },
      data: { status: 'failed', error: err.message, completedAt: new Date() },
    });
  }
}
