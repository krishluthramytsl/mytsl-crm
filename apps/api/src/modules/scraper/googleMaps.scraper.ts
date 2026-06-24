import axios from 'axios';
import { prisma } from '@bd-crm/database';
import { logger } from '../../lib/logger';
import { logGooglePlacesCost } from '../../lib/apiCostLogger';

const BASE = 'https://maps.googleapis.com/maps/api/place';

interface PlaceResult {
  name: string;
  address: string;
  phone?: string;
  website?: string;
  rating?: number;
  category?: string;
  placeId: string;
}

function getApiKey(): string {
  const key = process.env['GOOGLE_PLACES_API_KEY'];
  if (!key) throw new Error('GOOGLE_PLACES_API_KEY not configured in .env');
  return key;
}

async function textSearch(query: string, key: string, pageToken?: string): Promise<{ results: any[]; nextToken?: string }> {
  const params: Record<string, string> = { query, key };
  if (pageToken) params['pagetoken'] = pageToken;

  const { data } = await axios.get(`${BASE}/textsearch/json`, { params });

  if (data.status === 'REQUEST_DENIED') throw new Error(`Google API: ${data.error_message}`);
  if (data.status === 'ZERO_RESULTS') return { results: [] };

  return { results: data.results ?? [], nextToken: data.next_page_token };
}

async function getPlaceDetails(placeId: string, key: string): Promise<Partial<PlaceResult>> {
  const { data } = await axios.get(`${BASE}/details/json`, {
    params: { place_id: placeId, fields: 'formatted_phone_number,website,rating,types', key },
  });
  const r = data.result ?? {};
  return {
    phone: r.formatted_phone_number,
    website: r.website,
    rating: r.rating,
    category: r.types?.[0]?.replace(/_/g, ' '),
  };
}

async function searchPlaces(keyword: string, city: string, maxResults: number): Promise<PlaceResult[]> {
  const key = getApiKey();
  const query = `${keyword} in ${city}`;
  const results: PlaceResult[] = [];
  let pageToken: string | undefined;
  let page = 0;

  while (results.length < maxResults && page < 3) {
    if (page > 0) await new Promise((r) => setTimeout(r, 2200));
    const { results: batch, nextToken } = await textSearch(query, key, pageToken);
    pageToken = nextToken;

    for (const place of batch) {
      if (results.length >= maxResults) break;
      let details: Partial<PlaceResult> = {};
      try {
        details = await getPlaceDetails(place.place_id, key);
        await new Promise((r) => setTimeout(r, 300));
      } catch { /* skip details */ }

      results.push({
        placeId: place.place_id,
        name: place.name,
        address: place.formatted_address ?? '',
        rating: details.rating ?? place.rating,
        phone: details.phone,
        website: details.website,
        category: details.category ?? place.types?.[0]?.replace(/_/g, ' '),
      });
    }
    if (!nextToken) break;
    page++;
  }

  return results.slice(0, maxResults);
}

export async function runGoogleMapsScrape(
  jobId: string,
  tenantId: string,
  userId: string,
  keyword: string,
  city: string,
  maxResults: number
): Promise<void> {
  await prisma.scraperJob.update({ where: { id: jobId }, data: { status: 'running' } });

  try {
    const places = await searchPlaces(keyword, city, maxResults);
    let imported = 0;

    // Log estimated cost: 1 text search per page (up to 3) + 1 place details per result
    const textSearchCalls = Math.min(3, Math.ceil(places.length / 20)) || 1;
    await logGooglePlacesCost(tenantId, userId,
      { textSearch: textSearchCalls, placeDetails: places.length },
      { keyword, city, maxResults, resultsFound: places.length }
    );

    for (const p of places) {
      try {
        await prisma.lead.create({
          data: {
            tenantId,
            firstName: p.name.split(' ')[0] ?? p.name,
            lastName: p.name.split(' ').slice(1).join(' ') || '.',
            company: p.name,
            phone: p.phone,
            website: p.website,
            location: city,
            source: 'scraper',
            notes: [
              `Scraped: "${keyword}" in ${city}`,
              p.rating ? `Rating: ${p.rating}` : '',
              p.category ? `Category: ${p.category}` : '',
              p.address,
            ].filter(Boolean).join(' · '),
          },
        });
        imported++;
      } catch { /* duplicate — skip */ }
    }

    await prisma.scraperJob.update({
      where: { id: jobId },
      data: { status: 'completed', totalFound: places.length, imported, completedAt: new Date() },
    });
    logger.info(`Maps scrape: ${imported}/${places.length} imported`);
  } catch (err: any) {
    logger.error('Maps scrape failed', { error: err.message });
    await prisma.scraperJob.update({
      where: { id: jobId },
      data: { status: 'failed', error: err.message, completedAt: new Date() },
    });
  }
}
