import { GoogleGenerativeAI } from '@google/generative-ai';
import { prisma } from '@bd-crm/database';
import { redis } from '../../lib/redis';
import { logger } from '../../lib/logger';

const CACHE_TTL = 7 * 24 * 60 * 60; // 7 days

function getClient() {
  const key = process.env['GEMINI_API_KEY'];
  if (!key) throw new Error('GEMINI_API_KEY not configured');
  return new GoogleGenerativeAI(key);
}

interface EnrichmentData {
  industry?: string;
  size?: string;
  revenue?: string;
  location?: string;
  description?: string;
  techStack?: string[];
}

async function enrichCompany(companyName: string, website?: string): Promise<EnrichmentData> {
  const cacheKey = `enrich:${companyName.toLowerCase().replace(/\s+/g, '-')}`;

  const cached = await redis.get(cacheKey);
  if (cached) return JSON.parse(cached) as EnrichmentData;

  const genAI = getClient();
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const prompt = `You are a business researcher. Given the company name "${companyName}"${website ? ` (website: ${website})` : ''}, provide a JSON object with the following fields:
- industry: string (e.g. "Technology", "Healthcare", "Retail")
- size: string (e.g. "1-10", "11-50", "51-200", "201-500", "500+")
- revenue: string (estimated annual revenue range, e.g. "$1M-$10M")
- location: string (headquarters city, country)
- description: string (one sentence about what the company does)
- techStack: string[] (likely technologies used, max 5)

Respond ONLY with valid JSON, no markdown, no explanation.`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim().replace(/```json\n?|\n?```/g, '');
    const data = JSON.parse(text) as EnrichmentData;
    await redis.setex(cacheKey, CACHE_TTL, JSON.stringify(data));
    return data;
  } catch (err) {
    logger.error('Gemini enrichment failed', err);
    throw new Error('AI enrichment failed');
  }
}

export async function enrichLead(leadId: string, tenantId: string) {
  const lead = await prisma.lead.findFirst({
    where: { id: leadId, tenantId, isDeleted: false },
  });
  if (!lead) throw new Error('Lead not found');
  if (!lead.company) throw new Error('Lead has no company name to enrich');

  const data = await enrichCompany(lead.company, lead.website ?? undefined);

  const updated = await prisma.lead.update({
    where: { id: leadId },
    data: {
      industry: data.industry ?? lead.industry,
      location: data.location ?? lead.location,
    },
  });

  if (lead.company && data.techStack && data.techStack.length > 0) {
    await prisma.company.upsert({
      where: { id: `${tenantId}-${lead.company.toLowerCase().replace(/\s+/g, '-')}` },
      update: { techStack: data.techStack, industry: data.industry, size: data.size, revenue: data.revenue, location: data.location },
      create: {
        id: `${tenantId}-${lead.company.toLowerCase().replace(/\s+/g, '-')}`,
        tenantId,
        name: lead.company,
        techStack: data.techStack,
        industry: data.industry,
        size: data.size,
        revenue: data.revenue,
        location: data.location,
        website: lead.website,
      },
    });
  }

  await prisma.activity.create({
    data: {
      tenantId,
      leadId,
      userId: (await prisma.user.findFirst({ where: { tenantId, role: 'admin' } }))?.id ?? leadId,
      type: 'note',
      subject: `AI enriched: ${lead.company}`,
      body: `Industry: ${data.industry ?? 'N/A'} · Size: ${data.size ?? 'N/A'} · ${data.description ?? ''}`,
    },
  });

  return { lead: updated, enrichment: data };
}

export async function enrichBatch(leadIds: string[], tenantId: string) {
  const results = [];
  for (const id of leadIds) {
    try {
      const result = await enrichLead(id, tenantId);
      results.push({ id, success: true, data: result.enrichment });
    } catch (err: any) {
      results.push({ id, success: false, error: err.message });
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  return results;
}
