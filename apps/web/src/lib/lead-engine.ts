import { classifyLead, classifyVerification, scoreLead } from './lead-scoring';
import type { GenerateLeadRequest, GenerateLeadResponse, Lead } from './lead-types';

type GooglePlace = {
  place_id: string;
  name: string;
  formatted_address?: string;
  rating?: number;
  user_ratings_total?: number;
  business_status?: string;
  types?: string[];
  geometry?: { location?: { lat: number; lng: number } };
};

type GooglePlaceDetails = {
  result?: {
    place_id: string;
    name: string;
    formatted_address?: string;
    formatted_phone_number?: string;
    international_phone_number?: string;
    website?: string;
    url?: string;
    rating?: number;
    user_ratings_total?: number;
    business_status?: string;
    types?: string[];
    geometry?: { location?: { lat: number; lng: number } };
  };
};

type SerpApiLocalResult = {
  place_id?: string;
  title?: string;
  rating?: number;
  reviews?: number;
  type?: string;
  address?: string;
  phone?: string;
  links?: { website?: string; directions?: string; phone?: string };
};

type SerpApiResponse = {
  local_results?: SerpApiLocalResult[];
  error?: string;
  search_metadata?: { status?: string };
};

type SerperPlace = {
  cid?: string;
  title?: string;
  address?: string;
  category?: string;
  rating?: number;
  ratingCount?: number;
  phoneNumber?: string;
  website?: string;
};

type SerperPlacesResponse = {
  places?: SerperPlace[];
  message?: string;
};

type PostcodesIoResult = {
  postcode: string;
  country: string;
  region: string | null;
  admin_district: string | null;
  admin_county: string | null;
  outcode: string;
  latitude: number | null;
  longitude: number | null;
};

type PostcodesIoResponse = {
  status: number;
  result?: PostcodesIoResult;
  error?: string;
};

type SearchTarget = {
  city: string;
  state: string;
  postcode: string;
  postcodeData: PostcodesIoResult;
};

const countryAliases: Record<string, string> = {
  uk: 'United Kingdom',
  uae: 'United Arab Emirates',
  usa: 'United States',
  us: 'United States',
  india: 'India',
  canada: 'Canada',
  australia: 'Australia',
  germany: 'Germany',
  france: 'France',
  singapore: 'Singapore',
};

const countryGlCodes: Record<string, string> = {
  'United Kingdom': 'uk',
  'United Arab Emirates': 'ae',
  'United States': 'us',
  India: 'in',
  Canada: 'ca',
  Australia: 'au',
  Germany: 'de',
  France: 'fr',
  Singapore: 'sg',
};

const countryWideSearchCities: Record<string, string[]> = {
  'United Kingdom': ['London', 'Birmingham', 'Manchester', 'Leeds', 'Glasgow', 'Liverpool', 'Bristol', 'Sheffield', 'Edinburgh', 'Cardiff', 'Nottingham', 'Newcastle upon Tyne', 'Leicester', 'Coventry', 'Belfast', 'Southampton', 'Reading', 'Oxford', 'Cambridge', 'Brighton'],
  'United States': ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'Austin'],
  India: ['Mumbai', 'Delhi', 'Bengaluru', 'Hyderabad', 'Ahmedabad', 'Chennai', 'Kolkata', 'Surat', 'Pune', 'Jaipur'],
  Canada: ['Toronto', 'Montreal', 'Vancouver', 'Calgary', 'Edmonton', 'Ottawa'],
  Australia: ['Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Adelaide'],
  Germany: ['Berlin', 'Hamburg', 'Munich', 'Cologne', 'Frankfurt'],
  France: ['Paris', 'Marseille', 'Lyon', 'Toulouse', 'Nice'],
  Singapore: ['Singapore'],
  'United Arab Emirates': ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman'],
};

function isAllPostcode(value?: string) {
  return ['all', 'any', '*'].includes((value ?? '').trim().toLowerCase());
}

function normalizePrompt(value: string) {
  return value
    .replace(/\besate\b/gi, 'estate')
    .replace(/\bestat\b/gi, 'estate')
    .replace(/\bresturant\b/gi, 'restaurant')
    .replace(/\bhospitel\b/gi, 'hospital')
    .replace(/\s+/g, ' ')
    .trim();
}

const promptStopWords = new Set(['a', 'an', 'and', 'area', 'business', 'businesses', 'companies', 'company', 'in', 'lead', 'leads', 'near', 'of', 'owner', 'owners', 'service', 'services', 'the']);

const promptAliases: Record<string, string[]> = {
  'real estate': ['real estate', 'estate agent', 'estate agency', 'property', 'properties', 'letting', 'lettings', 'realtor'],
  estate: ['estate agent', 'estate agency', 'real estate', 'property', 'properties', 'letting', 'lettings'],
  property: ['property', 'properties', 'estate agent', 'letting', 'lettings'],
  hospital: ['hospital', 'medical centre', 'medical center', 'clinic', 'healthcare', 'health care'],
  clinic: ['clinic', 'medical centre', 'medical center', 'healthcare', 'health care'],
  salon: ['salon', 'hair', 'beauty', 'barber', 'nail', 'spa'],
  restaurant: ['restaurant', 'food', 'cafe', 'bistro', 'grill', 'kitchen'],
  construction: ['construction', 'builder', 'builders', 'contractor', 'contractors'],
  dentist: ['dentist', 'dental', 'orthodontist'],
  pharmacy: ['pharmacy', 'chemist', 'drugstore'],
  gym: ['gym', 'fitness', 'health club'],
  hotel: ['hotel', 'guest house', 'guesthouse', 'lodging', 'accommodation'],
};

function titleCase(value: string) {
  return value
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function normalizeCountry(value: string) {
  const trimmed = value.trim();
  return countryAliases[trimmed.toLowerCase()] ?? titleCase(trimmed);
}

function parseIntent(prompt: string, country: string, postcodeData: PostcodesIoResult) {
  const normalizedCountry = normalizeCountry(country);
  const allPostcodes = isAllPostcode(postcodeData.postcode);
  const normalizedPrompt = normalizePrompt(prompt);
  const normalizedState = postcodeData.region || postcodeData.country;
  const normalizedCity = allPostcodes ? '' : postcodeData.admin_district || postcodeData.admin_county || (normalizedCountry === 'United Kingdom' ? postcodeData.outcode : postcodeData.postcode);
  const normalizedPostcode = postcodeData.postcode;
  const normalizedOutcode = allPostcodes ? '' : postcodeData.outcode || normalizedPostcode.split(/\s+/)[0] || normalizedPostcode;
  const cleanedPrompt = normalizedPrompt
    .replace(new RegExp(`\\b${country}\\b`, 'i'), '')
    .replace(allPostcodes ? /$^/ : new RegExp(`\\b${normalizedPostcode}\\b`, 'i'), '')
    .replace(/\bin\b|\bfrom\b|\bnear\b/gi, '')
    .trim();
  const industry = titleCase(cleanedPrompt || normalizedPrompt);
  const keywords = [...new Set(`${industry} ${normalizedPostcode} ${normalizedCity} ${normalizedState} ${normalizedCountry}`.split(/\s+/).map((word) => word.replace(/[^\w-]/g, '').toLowerCase()).filter(Boolean))];
  const locationParts = [...new Set([allPostcodes ? '' : normalizedPostcode, normalizedCity, normalizedState, normalizedCountry].filter(Boolean))];
  return {
    industry,
    city: normalizedCity,
    state: normalizedState,
    country: normalizedCountry,
    postcode: normalizedPostcode,
    outcode: normalizedOutcode,
    location: locationParts.join(', '),
    latitude: postcodeData.latitude,
    longitude: postcodeData.longitude,
    audience: 'B2B' as const,
    keywords,
  } as GenerateLeadResponse['promptIntent'];
}

function fallbackPostcodeData(postcode: string, country: string): PostcodesIoResult {
  const normalizedCountry = normalizeCountry(country);
  const normalizedPostcode = postcode.trim().toUpperCase();
  return {
    postcode: normalizedPostcode,
    country: normalizedCountry,
    region: normalizedCountry,
    admin_district: '',
    admin_county: '',
    outcode: normalizedPostcode.split(/\s+/)[0] || normalizedPostcode,
    latitude: null,
    longitude: null,
  };
}

function searchTargetsForIntent(intent: GenerateLeadResponse['promptIntent'], postcodeData: PostcodesIoResult, requestedVolume: number, exhaustive = false): SearchTarget[] {
  if (!isAllPostcode(intent.postcode)) {
    return [{ city: intent.city, state: intent.state, postcode: intent.postcode, postcodeData }];
  }
  const cities = countryWideSearchCities[intent.country] ?? [intent.country];
  const targetCount = exhaustive ? cities.length : Math.min(cities.length, Math.max(4, Math.ceil(requestedVolume / 8)));
  const cityTargets = cities.slice(0, targetCount).map((city) => ({ city, state: intent.country, postcode: intent.postcode, postcodeData }));
  if (!exhaustive) return cityTargets;
  return [{ city: '', state: intent.country, postcode: intent.postcode, postcodeData }, ...cityTargets];
}

function radiusToKm(radiusValue?: number, radiusUnit?: 'km' | 'miles') {
  if (!radiusValue) return undefined;
  return radiusUnit === 'miles' ? radiusValue * 1.609344 : radiusValue;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function distanceKmBetween(lat1?: number | null, lon1?: number | null, lat2?: number | null, lon2?: number | null) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return undefined;
  const toRad = (value: number) => (value * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function extractUkPostcode(value: string) {
  return value.toUpperCase().match(/\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/)?.[0].replace(/\s+/, ' ');
}

function hasUkLocationSignal(address: string) {
  return Boolean(extractUkPostcode(address) || /\b(united kingdom|uk|england|scotland|wales|northern ireland)\b/i.test(address));
}

function hasCountryLocationSignal(address: string, country: string) {
  const normalizedAddress = normalizedText(address);
  const normalizedCountry = normalizedText(country);
  if (!normalizedAddress) return false;
  if (country === 'United Kingdom') return hasUkLocationSignal(address);
  if (normalizedCountry && normalizedAddress.includes(normalizedCountry)) return true;
  const hints: Record<string, Array<string | RegExp>> = {
    'United States': ['usa', 'united states', /\b[A-Z]{2}\s+\d{5}(?:-\d{4})?\b/],
    India: ['india', 'mumbai', 'delhi', 'bengaluru', 'bangalore', 'hyderabad', 'ahmedabad', 'chennai', 'kolkata', 'surat', 'pune', 'jaipur', /\b\d{6}\b/],
    Canada: ['canada', /\b[A-Z]\d[A-Z]\s?\d[A-Z]\d\b/i],
    Australia: ['australia', /\b(?:nsw|vic|qld|wa|sa|tas|act|nt)\s+\d{4}\b/i],
    Germany: ['germany', 'deutschland', /\b\d{5}\b/],
    France: ['france', /\b\d{5}\b/],
    Singapore: ['singapore', /\b\d{6}\b/],
    'United Arab Emirates': ['united arab emirates', 'uae', 'dubai', 'abu dhabi', 'sharjah', 'ajman'],
  };
  return (hints[country] ?? []).some((hint) => {
    if (typeof hint === 'string') return normalizedAddress.includes(normalizedText(hint));
    return hint.test(address);
  });
}

const postcodeDistanceCache = new Map<string, Promise<PostcodesIoResult | null>>();

async function lookupUkPostcodeLoose(postcode: string) {
  const normalized = postcode.trim().toUpperCase();
  if (!postcodeDistanceCache.has(normalized)) {
    postcodeDistanceCache.set(normalized, (async () => {
      try {
        const response = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(normalized)}`, { cache: 'no-store' });
        if (!response.ok) return null;
        const data = (await response.json()) as PostcodesIoResponse;
        return data.result ?? null;
      } catch {
        return null;
      }
    })());
  }
  return postcodeDistanceCache.get(normalized)!;
}

async function enrichUkLeadDistances(leads: Lead[], origin: PostcodesIoResult) {
  if (origin.latitude == null || origin.longitude == null) return leads;
  return Promise.all(
    leads.map(async (lead) => {
      if (lead.country !== 'United Kingdom' || lead.distanceKm != null) return lead;
      const rowPostcode = extractUkPostcode(lead.location);
      if (!rowPostcode) return lead;
      const rowPostcodeData = await lookupUkPostcodeLoose(rowPostcode);
      const distanceKm = distanceKmBetween(origin.latitude, origin.longitude, rowPostcodeData?.latitude, rowPostcodeData?.longitude);
      if (distanceKm == null) return lead;
      return { ...lead, distanceKm, distanceMiles: distanceKm / 1.609344 };
    })
  );
}

function domainFromUrl(url?: string) {
  if (!url) return '';
  try {
    const href = /^(https?:)?\/\//i.test(url) ? url : `https://${url}`;
    return new URL(href).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

function websiteOrigin(url?: string) {
  if (!url) return '';
  try {
    const href = /^(https?:)?\/\//i.test(url) ? url : `https://${url}`;
    return new URL(href).origin;
  } catch {
    return '';
  }
}

function extractPublicEmails(text: string, websiteUrl: string) {
  const domain = domainFromUrl(websiteUrl);
  const emails = [...text.matchAll(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi)]
    .map((match) => match[0].toLowerCase())
    .filter((email) => isLikelyRealBusinessEmail(email, domain));
  const unique = [...new Set(emails)];
  const preferred = unique.find((email) => domain && email.endsWith(`@${domain}`));
  return preferred ?? unique.find((email) => /^(info|hello|contact|sales|enquiries|admin|office)@/i.test(email)) ?? unique[0] ?? '';
}

function extractLinkedInUrl(text: string) {
  const urls = [...text.matchAll(/https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/(?:company|in)\/[^\s"'<>\\)]+/gi)]
    .map((match) => match[0].replace(/[.,;]+$/, ''))
    .filter((url) => !/shareArticle|feed|pulse|learning/i.test(url));
  return [...new Set(urls)][0] ?? '';
}

function isLikelyRealBusinessEmail(email: string, websiteDomain: string) {
  const [local = '', emailDomain = ''] = email.toLowerCase().split('@');
  if (!local || !emailDomain || !emailDomain.includes('.')) return false;
  if (/\.(png|jpe?g|gif|webp|svg|css|js|ico|pdf)$/i.test(email)) return false;
  if (/(example|sample|dummy|fake|invalid|domain|yourdomain|placeholder|test)\./i.test(emailDomain)) return false;
  if (/^(test|demo|dummy|fake|sample|example|noreply|no-reply|donotreply|do-not-reply)$/i.test(local)) return false;
  if (/(^|\.)sentry\.io$|(^|\.)wixpress\.com$|(^|\.)schema\.org$|(^|\.)wordpress\.org$/i.test(emailDomain)) return false;
  const disposableDomains = new Set(['mailinator.com', 'tempmail.com', '10minutemail.com', 'guerrillamail.com', 'yopmail.com']);
  if (disposableDomains.has(emailDomain)) return false;
  if (websiteDomain) {
    const sameDomain = emailDomain === websiteDomain || emailDomain.endsWith(`.${websiteDomain}`);
    const commonBusinessInbox = /^(info|hello|contact|sales|enquiries|enquiry|admin|office|support|team|mail)$/i.test(local);
    const publicProvider = /^(gmail|googlemail|outlook|hotmail|live|yahoo|icloud|aol)\.com$/i.test(emailDomain);
    return sameDomain || (publicProvider && commonBusinessInbox);
  }
  return true;
}

async function fetchText(url: string) {
  const response = await fetch(url, {
    cache: 'no-store',
    signal: AbortSignal.timeout(6000),
    headers: { 'User-Agent': 'Mozilla/5.0 BDCRMLeadBot/1.0' },
  });
  if (!response.ok) return '';
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('text/html') && !contentType.includes('text/plain')) return '';
  return response.text();
}

async function discoverContactSignals(websiteUrl: string) {
  const origin = websiteOrigin(websiteUrl);
  if (!origin) return { emailAddress: '', linkedInUrl: '' };
  const paths = ['', '/contact', '/contact-us', '/about', '/about-us', '/team'];
  let emailAddress = '';
  let linkedInUrl = '';
  for (const path of paths) {
    try {
      const text = await fetchText(`${origin}${path}`);
      if (!emailAddress) emailAddress = extractPublicEmails(text, websiteUrl);
      if (!linkedInUrl) linkedInUrl = extractLinkedInUrl(text);
      if (emailAddress && linkedInUrl) break;
    } catch {
      // ignore
    }
  }
  return { emailAddress, linkedInUrl };
}

async function enrichContactSignals(leads: Lead[]) {
  const limited = leads.slice(0, 200);
  const enriched = await Promise.all(
    limited.map(async (lead) => {
      if ((!lead.emailAddress || !lead.linkedInUrl) && lead.websiteUrl) {
        const signals = await discoverContactSignals(lead.websiteUrl);
        const emailAddress = lead.emailAddress || signals.emailAddress;
        const linkedInUrl = lead.linkedInUrl || signals.linkedInUrl;
        return {
          ...lead,
          emailAddress,
          linkedInUrl,
          verificationStatus: emailAddress ? classifyVerification({ ...lead, emailAddress }) : lead.verificationStatus,
        };
      }
      return lead;
    })
  );
  return [...enriched, ...leads.slice(limited.length)];
}

function normalizedText(value?: string) {
  return (value ?? '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function promptNeedles(prompt: string) {
  const normalizedPrompt = normalizedText(prompt);
  const terms = normalizedPrompt.split(' ').filter((term) => term.length > 1 && !promptStopWords.has(term));
  const needles = new Set<string>();
  if (normalizedPrompt && !promptStopWords.has(normalizedPrompt)) needles.add(normalizedPrompt);
  terms.forEach((term) => {
    needles.add(term);
    (promptAliases[term] ?? []).forEach((alias) => needles.add(normalizedText(alias)));
  });
  Object.entries(promptAliases).forEach(([key, aliases]) => {
    if (normalizedPrompt.includes(key)) aliases.forEach((alias) => needles.add(normalizedText(alias)));
  });
  return [...needles].filter(Boolean);
}

function matchesPrompt(lead: Lead, prompt: string) {
  const needles = promptNeedles(prompt);
  if (!needles.length) return true;
  const haystack = normalizedText([lead.companyName, lead.businessCategory, lead.location, domainFromUrl(lead.websiteUrl)].join(' '));
  return needles.some((needle) => haystack.includes(needle));
}

function hasRealProviderIdentity(lead: Lead, intent: GenerateLeadResponse['promptIntent']) {
  const name = normalizedText(lead.companyName);
  const address = normalizedText(lead.location);
  const genericLocation = normalizedText(providerLocation(intent.country, intent.city, intent.postcode));
  if (!name || name === 'unknown business' || name.length < 3) return false;
  if (address && address !== normalizedText(intent.country) && address !== genericLocation) {
    return hasCountryLocationSignal(lead.location, intent.country);
  }
  if (isAllPostcode(intent.postcode)) return false;
  return true;
}

function matchesLocation(lead: Lead, intent: GenerateLeadResponse['promptIntent']) {
  const address = normalizedText(lead.location);
  const postcode = normalizedText(intent.postcode);
  const outcode = normalizedText(intent.outcode ?? '');
  const city = normalizedText(intent.city);
  const state = normalizedText(intent.state);
  const country = normalizedText(intent.country);
  if (lead.country !== intent.country) return false;
  if (isAllPostcode(intent.postcode)) return hasCountryLocationSignal(lead.location, intent.country);
  if (!hasCountryLocationSignal(lead.location, intent.country)) return false;
  if (intent.country === 'United Kingdom') {
    return Boolean(
      (postcode && address.includes(postcode)) ||
        (outcode && address.includes(outcode)) ||
        (city && city !== postcode && address.includes(city)) ||
        (state && state !== country && address.includes(state))
    );
  }
  if (country && address.includes(country)) return true;
  if (city && city !== postcode && address.includes(city)) return true;
  if (state && state !== country && address.includes(state)) return true;
  return false;
}

function normalizedPhone(value?: string) {
  return (value ?? '').replace(/\D/g, '');
}

function googleMapsSearchUrl(name: string, address?: string, country?: string) {
  const query = [name, address, country].filter(Boolean).join(', ');
  return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : '';
}

function providerQuery(prompt: string, country: string, city: string, postcode: string, radiusValue?: number, radiusUnit?: 'km' | 'miles') {
  const allPostcodes = isAllPostcode(postcode);
  const parts = allPostcodes ? [city, country] : city && city !== postcode ? [postcode, city, country] : [postcode, country];
  const radiusText = !allPostcodes && radiusValue ? ` within ${radiusValue} ${radiusUnit ?? 'km'}` : '';
  return `${prompt} near ${parts.filter(Boolean).join(', ')}${radiusText}`;
}

function providerLocation(country: string, city: string, postcode: string) {
  const parts = isAllPostcode(postcode) ? [city, country] : city && city !== postcode ? [postcode, city, country] : [postcode, country];
  return parts.filter(Boolean).join(', ');
}

function cityFromAddress(address?: string, fallback = '') {
  const text = (address ?? '').trim();
  if (!text) return fallback;
  const ukPostcode = extractUkPostcode(text);
  const withoutPostcode = ukPostcode ? text.replace(ukPostcode, '') : text;
  const parts = withoutPostcode
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .filter((part) => !/^(united kingdom|uk|england|scotland|wales|northern ireland)$/i.test(part));
  const candidate = parts[parts.length - 1] ?? fallback;
  return /^(all|any|\*)$/i.test(candidate) ? fallback : candidate;
}

async function googleJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Google Places request failed with ${response.status}.`);
  return (await response.json()) as T;
}

async function lookupPostcode(postcode: string, country: string) {
  const normalizedCountry = normalizeCountry(country);
  if (isAllPostcode(postcode)) return fallbackPostcodeData('All', normalizedCountry);
  if (normalizedCountry !== 'United Kingdom') return fallbackPostcodeData(postcode, normalizedCountry);
  try {
    const response = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(postcode.trim())}`, { cache: 'no-store' });
    const data = (await response.json()) as PostcodesIoResponse;
    if (!response.ok || !data.result) throw new Error(data.error || 'Postcode not found. Please enter a valid UK postcode.');
    return data.result;
  } catch (error) {
    if (error instanceof Error && error.message !== 'fetch failed') throw error;
    return fallbackPostcodeData(postcode, normalizedCountry);
  }
}

async function fetchGooglePlaces(prompt: string, country: string, state: string, city: string, postcode: string, volume: number, postcodeData: PostcodesIoResult, radiusValue?: number, radiusUnit?: 'km' | 'miles') {
  const apiKey = process.env['GOOGLE_MAPS_API_KEY'];
  if (!apiKey) throw new Error('Real-time lead generation needs GOOGLE_MAPS_API_KEY in .env.local. No fake/demo leads were generated.');
  const params = new URLSearchParams({ query: providerQuery(prompt, country, city, postcode, radiusValue, radiusUnit), key: apiKey });
  const radiusKm = radiusToKm(radiusValue, radiusUnit);
  if (postcodeData.latitude != null && postcodeData.longitude != null) {
    params.set('location', `${postcodeData.latitude},${postcodeData.longitude}`);
    if (radiusKm) params.set('radius', String(Math.round(radiusKm * 1000)));
  }
  const searchUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?${params.toString()}`;
  const search = await googleJson<{ results?: GooglePlace[]; status?: string; error_message?: string }>(searchUrl);
  if (search.status && !['OK', 'ZERO_RESULTS'].includes(search.status)) throw new Error(search.error_message || `Google Places returned ${search.status}.`);
  const places = (search.results ?? []).slice(0, Math.min(volume, 60));
  return Promise.all(
    places.map(async (place, index) => {
      const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(place.place_id)}&fields=place_id,name,formatted_address,formatted_phone_number,international_phone_number,website,url,rating,user_ratings_total,business_status,types,geometry&key=${apiKey}`;
      const details = await googleJson<GooglePlaceDetails>(detailsUrl);
      return mapGooglePlaceToLead(details.result ?? place, country, state, city, postcode, index, postcodeData);
    })
  );
}

async function fetchSerpApiPlaces(prompt: string, country: string, state: string, city: string, postcode: string, volume: number, radiusValue?: number, radiusUnit?: 'km' | 'miles', pageOffset = 0) {
  const apiKey = process.env['SERPAPI_API_KEY'];
  if (!apiKey) return [];
  const location = providerLocation(country, city, postcode);
  const pages = Math.ceil(Math.min(volume, 500) / 20);
  const results: SerpApiLocalResult[] = [];
  const startPage = Math.max(0, pageOffset);
  for (let page = startPage; page < startPage + pages; page += 1) {
    const params = new URLSearchParams({ api_key: apiKey, engine: 'google_local', device: 'desktop', q: providerQuery(prompt, country, city, postcode, radiusValue, radiusUnit), location, hl: 'en', gl: countryGlCodes[country] ?? 'us' });
    if (page > 0) params.set('start', String(page * 20));
    const response = await fetch(`https://serpapi.com/search.json?${params.toString()}`, { cache: 'no-store' });
    if (response.status === 429) break;
    if (!response.ok) throw new Error(`SerpAPI request failed with ${response.status}.`);
    const data = (await response.json()) as SerpApiResponse;
    if (data.error) throw new Error(`SerpAPI returned an error: ${data.error}`);
    results.push(...(data.local_results ?? []));
    if ((data.local_results ?? []).length < 20 || results.length >= volume) break;
  }
  return results.slice(0, volume).map((result, index) => mapSerpApiPlaceToLead(result, country, state, city, postcode, index));
}

async function fetchSerperPlaces(prompt: string, country: string, state: string, city: string, postcode: string, volume: number, radiusValue?: number, radiusUnit?: 'km' | 'miles', pageOffset = 0) {
  const apiKey = process.env['SERPER_API_KEY'];
  if (!apiKey) return [];
  const pages = Math.ceil(Math.min(volume, 500) / 10);
  const results: SerperPlace[] = [];
  const startPage = Math.max(1, pageOffset + 1);
  for (let page = startPage; page < startPage + pages; page += 1) {
    const response = await fetch('https://google.serper.dev/places', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'X-API-KEY': apiKey },
      body: JSON.stringify({ q: providerQuery(prompt, country, city, postcode, radiusValue, radiusUnit), location: providerLocation(country, city, postcode), gl: countryGlCodes[country] ?? 'us', hl: 'en', page }),
    });
    if (response.status === 429) break;
    if (!response.ok) throw new Error(`Serper request failed with ${response.status}.`);
    const data = (await response.json()) as SerperPlacesResponse;
    if (data.message && !data.places?.length) throw new Error(`Serper returned an error: ${data.message}`);
    results.push(...(data.places ?? []));
    if ((data.places ?? []).length < 10 || results.length >= volume) break;
  }
  return results.slice(0, volume).map((result, index) => mapSerperPlaceToLead(result, country, state, city, postcode, index));
}

function mapGooglePlaceToLead(place: NonNullable<GooglePlaceDetails['result']> | GooglePlace, country: string, state: string, city: string, postcode: string, index: number, postcodeData: PostcodesIoResult): Lead {
  const websiteUrl = 'website' in place ? place.website ?? '' : '';
  const phoneNumber = 'international_phone_number' in place ? place.international_phone_number || place.formatted_phone_number || '' : '';
  const googleRating = place.rating ?? 0;
  const reviewsCount = place.user_ratings_total ?? 0;
  const aiLeadScore = scoreLead({ googleRating, reviewsCount, hasWebsite: Boolean(websiteUrl), hasLinkedIn: false, hasSocial: false, hasEmail: false, hasPhone: Boolean(phoneNumber), revenueSignal: reviewsCount > 100 ? 12 : 6 });
  const distanceKm = distanceKmBetween(postcodeData.latitude, postcodeData.longitude, place.geometry?.location?.lat, place.geometry?.location?.lng);
  const lead = {
    id: place.place_id || `google_${index}`,
    companyName: place.name,
    contactPersonName: '',
    emailAddress: '',
    phoneNumber,
    whatsappNumber: '',
    websiteUrl,
    linkedInUrl: '',
    socialUrl: 'url' in place ? place.url ?? '' : '',
    googleMapsUrl: googleMapsSearchUrl(place.name, place.formatted_address, country),
    businessCategory: ((place.types ?? ['business'])[0] ?? 'business').replace(/_/g, ' '),
    companySize: 'Unknown',
    city: cityFromAddress(place.formatted_address, city),
    state,
    country,
    postcode: extractUkPostcode(place.formatted_address ?? '') || postcode,
    location: place.formatted_address ?? country,
    ...(distanceKm != null && { distanceKm, distanceMiles: distanceKm / 1.609344 }),
    googleRating,
    reviewsCount,
    revenueEstimate: 'Unknown',
    leadSource: 'Google Places API',
    aiLeadScore,
    leadTemperature: classifyLead(aiLeadScore),
    verificationStatus: 'Needs Review' as const,
    confidenceScore: Math.min(98, aiLeadScore + (place.business_status === 'OPERATIONAL' ? 8 : 0)),
    lastUpdatedTime: new Date().toISOString(),
  } as Lead;
  lead.verificationStatus = place.business_status === 'OPERATIONAL' ? classifyVerification(lead) : 'Needs Review';
  return lead;
}

function mapSerpApiPlaceToLead(place: SerpApiLocalResult, country: string, state: string, city: string, postcode: string, index: number): Lead {
  const websiteUrl = place.links?.website ?? '';
  const phoneNumber = place.phone ?? place.links?.phone ?? '';
  const googleRating = place.rating ?? 0;
  const reviewsCount = place.reviews ?? 0;
  const aiLeadScore = scoreLead({ googleRating, reviewsCount, hasWebsite: Boolean(websiteUrl), hasLinkedIn: false, hasSocial: false, hasEmail: false, hasPhone: Boolean(phoneNumber), revenueSignal: reviewsCount > 100 ? 12 : 6 });
  const lead: Lead = {
    id: place.place_id ? `serpapi_${place.place_id}` : `serpapi_${index}`,
    companyName: place.title ?? 'Unknown business',
    contactPersonName: '',
    emailAddress: '',
    phoneNumber,
    whatsappNumber: '',
    websiteUrl,
    linkedInUrl: '',
    socialUrl: place.links?.directions ?? '',
    googleMapsUrl: googleMapsSearchUrl(place.title ?? '', place.address, country),
    businessCategory: place.type ?? 'business',
    companySize: 'Unknown',
    city: cityFromAddress(place.address, city),
    state,
    country,
    postcode: extractUkPostcode(place.address ?? '') || postcode,
    location: place.address ?? providerLocation(country, city, postcode),
    googleRating,
    reviewsCount,
    revenueEstimate: 'Unknown',
    leadSource: 'SerpAPI Google Local',
    aiLeadScore,
    leadTemperature: classifyLead(aiLeadScore),
    verificationStatus: 'Needs Review',
    confidenceScore: Math.min(95, aiLeadScore + (Boolean(websiteUrl) ? 5 : 0) + (Boolean(phoneNumber) ? 5 : 0)),
    lastUpdatedTime: new Date().toISOString(),
  };
  lead.verificationStatus = classifyVerification(lead);
  return lead;
}

function mapSerperPlaceToLead(place: SerperPlace, country: string, state: string, city: string, postcode: string, index: number): Lead {
  const websiteUrl = place.website ?? '';
  const phoneNumber = place.phoneNumber ?? '';
  const googleRating = place.rating ?? 0;
  const reviewsCount = place.ratingCount ?? 0;
  const aiLeadScore = scoreLead({ googleRating, reviewsCount, hasWebsite: Boolean(websiteUrl), hasLinkedIn: false, hasSocial: false, hasEmail: false, hasPhone: Boolean(phoneNumber), revenueSignal: reviewsCount > 100 ? 12 : 6 });
  const lead: Lead = {
    id: place.cid ? `serper_${place.cid}` : `serper_${index}`,
    companyName: place.title ?? 'Unknown business',
    contactPersonName: '',
    emailAddress: '',
    phoneNumber,
    whatsappNumber: '',
    websiteUrl,
    linkedInUrl: '',
    socialUrl: '',
    googleMapsUrl: googleMapsSearchUrl(place.title ?? '', place.address, country),
    businessCategory: place.category ?? 'business',
    companySize: 'Unknown',
    city: cityFromAddress(place.address, city),
    state,
    country,
    postcode: extractUkPostcode(place.address ?? '') || postcode,
    location: place.address ?? providerLocation(country, city, postcode),
    googleRating,
    reviewsCount,
    revenueEstimate: 'Unknown',
    leadSource: 'Serper Places',
    aiLeadScore,
    leadTemperature: classifyLead(aiLeadScore),
    verificationStatus: 'Needs Review',
    confidenceScore: Math.min(95, aiLeadScore + (Boolean(websiteUrl) ? 5 : 0) + (Boolean(phoneNumber) ? 5 : 0)),
    lastUpdatedTime: new Date().toISOString(),
  };
  lead.verificationStatus = classifyVerification(lead);
  return lead;
}

function dedupeLeads(leads: Lead[]) {
  const seen = new Set<string>();
  return leads.filter((lead) => {
    const name = normalizedText(lead.companyName);
    const address = normalizedText(lead.location);
    const domain = domainFromUrl(lead.websiteUrl);
    const phone = normalizedPhone(lead.phoneNumber);
    const providerId = normalizedText(lead.id.replace(/^(google|serpapi|serper)_/i, ''));
    if (!name || name === 'unknown business') return false;
    const keys = [
      providerId && `id:${providerId}`,
      domain && `domain:${domain}`,
      phone.length >= 7 && `phone:${phone}`,
      name && address && `name-address:${name}|${address}`,
      name && phone.length >= 7 && `name-phone:${name}|${phone}`,
      name && domain && `name-domain:${name}|${domain}`,
    ].filter(Boolean) as string[];
    if (!keys.length || keys.some((key) => seen.has(key))) return false;
    keys.forEach((key) => seen.add(key));
    return true;
  });
}

function leadExcludeKeys(lead: Lead) {
  const name = normalizedText(lead.companyName);
  const address = normalizedText(lead.location);
  const domain = domainFromUrl(lead.websiteUrl);
  const phone = normalizedPhone(lead.phoneNumber);
  const providerId = normalizedText(lead.id.replace(/^(google|serpapi|serper)_/i, ''));
  return [
    providerId && `id:${providerId}`,
    domain && `domain:${domain}`,
    phone.length >= 7 && `phone:${phone}`,
    name && address && `name-address:${name}|${address}`,
    name && phone.length >= 7 && `name-phone:${name}|${phone}`,
    name && domain && `name-domain:${name}|${domain}`,
  ].filter(Boolean) as string[];
}

function excludePreviouslyGenerated(leads: Lead[], excludedLeadKeys?: string[]) {
  const excluded = new Set(excludedLeadKeys ?? []);
  if (!excluded.size) return leads;
  return leads.filter((lead) => !leadExcludeKeys(lead).some((key) => excluded.has(key)));
}

function hasCompleteTableData(lead: Lead, requireDistance: boolean) {
  return Boolean(
    lead.companyName.trim() &&
      Number.isFinite(lead.aiLeadScore) &&
      lead.verificationStatus &&
      lead.leadSource.trim() &&
      (lead.city.trim() || lead.postcode.trim()) &&
      lead.location.trim() &&
      (!requireDistance || lead.distanceKm != null) &&
      lead.emailAddress.trim() &&
      lead.phoneNumber.trim() &&
      lead.linkedInUrl.trim() &&
      lead.websiteUrl.trim() &&
      lead.googleMapsUrl.trim() &&
      Number(lead.googleRating) > 0
  );
}

export async function generateLeads(request: GenerateLeadRequest): Promise<GenerateLeadResponse> {
  if (!request.country || request.country.trim().length < 2) throw new Error('Please select the country before generating leads.');
  if (!request.postcode || (request.postcode.trim().length < 3 && !isAllPostcode(request.postcode))) throw new Error('Please enter the postcode or select All before generating leads.');

  const postcodeData = await lookupPostcode(request.postcode, request.country);
  const intent = parseIntent(request.prompt, request.country, postcodeData);
  const requestedVolume = Math.max(1, Math.min(request.volume ?? 25, 500));
  const allPostcodes = isAllPostcode(intent.postcode);
  const radiusValue = !allPostcodes && request.radiusValue ? Math.max(1, Math.min(Number(request.radiusValue), 1000)) : undefined;
  const radiusUnit = request.radiusUnit === 'miles' ? 'miles' : 'km';
  const radiusKm = radiusToKm(radiusValue, radiusUnit);
  intent.latitude = postcodeData.latitude;
  intent.longitude = postcodeData.longitude;
  if (radiusValue != null) intent.radiusValue = radiusValue;
  intent.radiusUnit = radiusUnit as 'km' | 'miles';
  const providerVolume = request.requireCompleteData ? 500 : Math.min(500, Math.max(requestedVolume * 3, requestedVolume));
  const hasGoogleKey = Boolean(process.env['GOOGLE_MAPS_API_KEY']);
  const hasSerpApiKey = Boolean(process.env['SERPAPI_API_KEY']);
  const hasSerperKey = Boolean(process.env['SERPER_API_KEY']);
  if (!hasGoogleKey && !hasSerpApiKey && !hasSerperKey) throw new Error('Real-time lead generation needs GOOGLE_MAPS_API_KEY, SERPAPI_API_KEY, or SERPER_API_KEY in .env.local. No fake/demo leads were generated.');

  const useGooglePlaces = hasGoogleKey;
  const useSerpApiPlaces = !useGooglePlaces && hasSerpApiKey;
  const useSerperPlaces = !useGooglePlaces && !useSerpApiPlaces && hasSerperKey;
  const searchTargets = searchTargetsForIntent(intent, postcodeData, requestedVolume, allPostcodes || Boolean(request.requireCompleteData));
  const targetVolume = Math.max(10, Math.ceil(providerVolume / searchTargets.length));
  const rawLeads: Lead[] = [];
  const pageOffset = Math.max(0, Number(request.pageOffset ?? 0));

  for (const target of searchTargets) {
    const targetResults = await Promise.allSettled([
      useGooglePlaces ? fetchGooglePlaces(intent.industry, intent.country, target.state, target.city, target.postcode, targetVolume, target.postcodeData, radiusValue, radiusUnit) : Promise.resolve([]),
      useSerpApiPlaces ? fetchSerpApiPlaces(intent.industry, intent.country, target.state, target.city, target.postcode, targetVolume, radiusValue, radiusUnit, pageOffset) : Promise.resolve([]),
      useSerperPlaces ? fetchSerperPlaces(intent.industry, intent.country, target.state, target.city, target.postcode, targetVolume, radiusValue, radiusUnit, pageOffset) : Promise.resolve([]),
    ]);
    targetResults.forEach((result) => { if (result.status === 'fulfilled') rawLeads.push(...result.value); });
    if (dedupeLeads(rawLeads).length >= providerVolume) break;
    if (allPostcodes) await sleep(350);
  }

  if (!rawLeads.length) throw new Error('No real-time leads were found from the connected providers. No fake/demo data was generated.');

  let leads = excludePreviouslyGenerated(dedupeLeads(rawLeads), request.excludedLeadKeys);
  leads = await enrichUkLeadDistances(leads, postcodeData);
  leads = await enrichContactSignals(leads);
  leads = leads.filter((lead) => {
    const canCalculateRadius = !allPostcodes && intent.country === 'United Kingdom' && postcodeData.latitude != null && postcodeData.longitude != null && radiusKm != null;
    const insideRadius = !canCalculateRadius || (lead.distanceKm != null && lead.distanceKm <= radiusKm + 0.25);
    return insideRadius && hasRealProviderIdentity(lead, intent) && matchesLocation(lead, intent) && matchesPrompt(lead, intent.industry);
  });

  const filters = request.filters;
  if (filters?.verifiedEmailsOnly) leads = leads.filter((lead) => lead.emailAddress);
  if (filters?.verifiedPhoneOnly) leads = leads.filter((lead) => lead.phoneNumber);
  if (filters?.websiteOnly) leads = leads.filter((lead) => lead.websiteUrl);
  if (request.requireCompleteData) leads = leads.filter((lead) => hasCompleteTableData(lead, !allPostcodes));
  leads = leads.slice(0, requestedVolume);

  if (!leads.length) throw new Error(request.requireCompleteData ? 'Real-time providers returned results, but no lead had every mandatory table column. Try a wider radius, higher lead count, All postcode, or a different prompt.' : 'Real-time providers returned results, but none matched this prompt, country, and location after duplicate and quality checks.');

  const verifiedLeads = leads.filter((lead) => lead.verificationStatus === 'Verified').length;
  return {
    jobId: `job_${globalThis.crypto.randomUUID()}`,
    status: 'completed',
    promptIntent: intent,
    generatedAt: new Date().toISOString(),
    leads,
    stats: {
      totalGenerated: leads.length,
      verifiedLeads,
      invalidRemoved: rawLeads.length - leads.length,
      conversionProbability: Math.round(leads.reduce((sum, lead) => sum + lead.aiLeadScore, 0) / Math.max(1, leads.length)),
    },
  };
}
