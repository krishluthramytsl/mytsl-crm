import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import { prisma } from '@bd-crm/database';
import { scrapeWebsite } from './website.scraper';
import { runGoogleMapsScrape } from './googleMaps.scraper';
import { runJustdialScrape } from './justdial.scraper';
import { runIndiaMArtScrape } from './indiamart.scraper';
import { detectTechStack } from './techStack.service';
import { findEmail } from './emailFinder.service';
import { searchDuckDuckGo, scrapeUrls } from './webSearch.scraper';

const router = Router();
router.use(authenticate);

function sanitizeText(value: string, maxLen = 200): string {
  return value.replace(/[<>"';&|`$\\]/g, '').trim().slice(0, maxLen);
}

function isValidHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeDomain(value: string): string {
  return value.replace(/[^a-zA-Z0-9.-]/g, '').toLowerCase().slice(0, 253);
}

// Google Maps scrape — starts BullMQ job
router.post('/maps', async (req: Request, res: Response) => {
  const { keyword: rawKeyword, city: rawCity, maxResults = 20 } = req.body as { keyword: string; city: string; maxResults?: number };
  if (!rawKeyword || !rawCity) { res.status(422).json({ error: 'keyword and city are required' }); return; }
  const keyword = sanitizeText(rawKeyword);
  const city    = sanitizeText(rawCity);
  if (!keyword || !city) { res.status(422).json({ error: 'keyword and city cannot be empty after sanitization' }); return; }

  const job = await prisma.scraperJob.create({
    data: { tenantId: req.user!.tenantId, type: 'google_maps', params: { keyword, city, maxResults }, status: 'pending' },
  });

  runGoogleMapsScrape(job.id, req.user!.tenantId, req.user!.userId, keyword, city, Math.min(Number(maxResults) || 20, 100))
    .catch(() => {});

  res.json({ jobId: job.id, status: 'pending' });
});

// Justdial scraper
router.post('/justdial', async (req: Request, res: Response) => {
  const { keyword: rawKeyword, city: rawCity, maxResults = 20 } = req.body as { keyword: string; city: string; maxResults?: number };
  if (!rawKeyword || !rawCity) { res.status(422).json({ error: 'keyword and city are required' }); return; }
  const keyword = sanitizeText(rawKeyword);
  const city    = sanitizeText(rawCity);
  if (!keyword || !city) { res.status(422).json({ error: 'keyword and city cannot be empty after sanitization' }); return; }

  const job = await prisma.scraperJob.create({
    data: { tenantId: req.user!.tenantId, type: 'justdial', params: { keyword, city, maxResults }, status: 'pending' },
  });

  runJustdialScrape(job.id, req.user!.tenantId, keyword, city, Math.min(Number(maxResults) || 20, 100)).catch(() => {});
  res.json({ jobId: job.id, status: 'pending' });
});

// IndiaMart scraper
router.post('/indiamart', async (req: Request, res: Response) => {
  const { keyword: rawKeyword, maxResults = 20 } = req.body as { keyword: string; maxResults?: number };
  if (!rawKeyword) { res.status(422).json({ error: 'keyword is required' }); return; }
  const keyword = sanitizeText(rawKeyword);
  if (!keyword) { res.status(422).json({ error: 'keyword cannot be empty after sanitization' }); return; }

  const job = await prisma.scraperJob.create({
    data: { tenantId: req.user!.tenantId, type: 'indiamart', params: { keyword, maxResults }, status: 'pending' },
  });

  runIndiaMArtScrape(job.id, req.user!.tenantId, keyword, Math.min(Number(maxResults) || 20, 100)).catch(() => {});
  res.json({ jobId: job.id, status: 'pending' });
});

// Website contact scraper
router.post('/website', async (req: Request, res: Response) => {
  const { url } = req.body as { url: string };
  if (!url) { res.status(422).json({ error: 'url is required' }); return; }
  if (!isValidHttpUrl(url)) { res.status(422).json({ error: 'url must be a valid http/https URL' }); return; }

  try {
    const result = await scrapeWebsite(url);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Tech stack detector
router.post('/tech-stack', async (req: Request, res: Response) => {
  const { url } = req.body as { url: string };
  if (!url) { res.status(422).json({ error: 'url is required' }); return; }
  if (!isValidHttpUrl(url)) { res.status(422).json({ error: 'url must be a valid http/https URL' }); return; }
  const result = await detectTechStack(url);
  res.json(result);
});

// Email finder
router.post('/find-email', async (req: Request, res: Response) => {
  const { firstName: rawFirst, lastName: rawLast, domain: rawDomain } = req.body as { firstName: string; lastName: string; domain: string };
  if (!rawFirst || !rawLast || !rawDomain) { res.status(422).json({ error: 'firstName, lastName, domain are required' }); return; }
  const firstName = sanitizeText(rawFirst, 100);
  const lastName  = sanitizeText(rawLast, 100);
  const domain    = sanitizeDomain(rawDomain);
  if (!firstName || !lastName || !domain) { res.status(422).json({ error: 'Invalid firstName, lastName, or domain' }); return; }
  const result = await findEmail(firstName, lastName, domain);
  res.json(result);
});

// Scraper job status
router.get('/jobs/:jobId', async (req: Request, res: Response) => {
  const job = await prisma.scraperJob.findFirst({ where: { id: req.params['jobId'] as string, tenantId: req.user!.tenantId } });
  if (!job) { res.status(404).json({ error: 'Job not found' }); return; }
  res.json(job);
});

// Scraper job history
router.get('/jobs', async (req: Request, res: Response) => {
  const jobs = await prisma.scraperJob.findMany({
    where: { tenantId: req.user!.tenantId },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });
  res.json(jobs);
});

// ─── Web Finder (free DuckDuckGo) ─────────────────────────────────────────────

// POST /web/search — returns URL list, nothing saved to DB
router.post('/web/search', async (req: Request, res: Response) => {
  const { query: rawQuery, maxResults = 15 } = req.body as { query: string; maxResults?: number };
  if (!rawQuery?.trim()) { res.status(422).json({ error: 'query is required' }); return; }
  const query = sanitizeText(rawQuery, 200);
  const limit = Math.min(Math.max(Number(maxResults) || 15, 1), 30);
  try {
    const results = await searchDuckDuckGo(query, limit);
    res.json({ results });
  } catch (err: any) {
    res.status(500).json({ error: err.message ?? 'Search failed' });
  }
});

// POST /web/scrape — scrape selected URLs and save to staging table
router.post('/web/scrape', async (req: Request, res: Response) => {
  const { sessionId: rawSession, topic: rawTopic, urls } = req.body as {
    sessionId: string;
    topic: string;
    urls: string[];
  };
  if (!rawSession?.trim() || !rawTopic?.trim()) {
    res.status(422).json({ error: 'sessionId and topic are required' }); return;
  }
  if (!Array.isArray(urls) || urls.length === 0) {
    res.status(422).json({ error: 'urls must be a non-empty array' }); return;
  }
  const validUrls = urls.filter(u => isValidHttpUrl(u)).slice(0, 20);
  if (validUrls.length === 0) {
    res.status(422).json({ error: 'No valid http/https URLs provided' }); return;
  }

  const sessionId = sanitizeText(rawSession, 100);
  const topic     = sanitizeText(rawTopic, 200);
  const tenantId  = req.user!.tenantId;

  const scraped = await scrapeUrls(validUrls);

  const saved = await Promise.all(
    scraped.map(d =>
      prisma.webScrapeResult.create({
        data: {
          tenantId,
          sessionId,
          topic,
          sourceUrl:   d.sourceUrl,
          domain:      d.domain,
          companyName: d.companyName ?? null,
          email:       d.email ?? null,
          phone:       d.phone ?? null,
          address:     d.address ?? null,
          description: d.description ?? null,
          linkedIn:    d.linkedIn ?? null,
          status:      d.status,
          errorMessage: d.errorMessage ?? null,
        },
      })
    )
  );

  res.json({ results: saved });
});

// GET /web/results — list staging results for the tenant
router.get('/web/results', async (req: Request, res: Response) => {
  const { sessionId } = req.query as { sessionId?: string };
  const where: any = { tenantId: req.user!.tenantId };
  if (sessionId) where.sessionId = sessionId;

  const results = await prisma.webScrapeResult.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
  res.json({ results });
});

// POST /web/import — convert staging results to leads
router.post('/web/import', async (req: Request, res: Response) => {
  const { ids } = req.body as { ids: string[] };
  if (!Array.isArray(ids) || ids.length === 0) {
    res.status(422).json({ error: 'ids must be a non-empty array' }); return;
  }

  const tenantId = req.user!.tenantId;
  const userId   = req.user!.userId;

  const records = await prisma.webScrapeResult.findMany({
    where: { id: { in: ids }, tenantId, status: 'scraped', importedLeadId: null },
  });

  const imported: { resultId: string; leadId: string }[] = [];

  for (const r of records) {
    const nameParts = (r.companyName ?? r.domain).split(/\s+/);
    const lead = await prisma.lead.create({
      data: {
        tenantId,
        assignedTo:  userId,
        firstName:   nameParts[0] ?? r.domain,
        lastName:    nameParts.slice(1).join(' ') || '-',
        company:     r.companyName ?? r.domain,
        email:       r.email ?? null,
        phone:       r.phone ?? null,
        location:    r.address ?? null,
        notes:       r.description ?? null,
        website:     r.sourceUrl,
        linkedinUrl: r.linkedIn ?? null,
        source:      'scraper',
        status:      'new',
      },
    });

    await prisma.webScrapeResult.update({
      where: { id: r.id },
      data:  { status: 'imported', importedLeadId: lead.id },
    });

    imported.push({ resultId: r.id, leadId: lead.id });
  }

  res.json({ imported, count: imported.length });
});

// DELETE /web/:id — delete a single staging result
router.delete('/web/:id', async (req: Request, res: Response) => {
  const id = req.params['id'] as string;
  const existing = await prisma.webScrapeResult.findFirst({
    where: { id, tenantId: req.user!.tenantId },
  });
  if (!existing) { res.status(404).json({ error: 'Result not found' }); return; }
  await prisma.webScrapeResult.delete({ where: { id } });
  res.json({ success: true });
});

export default router;
