import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import { prisma } from '@bd-crm/database';
import { scrapeWebsite } from './website.scraper';
import { runGoogleMapsScrape } from './googleMaps.scraper';
import { runJustdialScrape } from './justdial.scraper';
import { runIndiaMArtScrape } from './indiamart.scraper';
import { detectTechStack } from './techStack.service';
import { findEmail } from './emailFinder.service';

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
  const job = await prisma.scraperJob.findFirst({ where: { id: req.params['jobId']!, tenantId: req.user!.tenantId } });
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

export default router;
