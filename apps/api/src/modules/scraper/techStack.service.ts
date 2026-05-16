import axios from 'axios';

interface TechResult {
  techs: string[];
  error?: string;
}

const PATTERNS: Array<{ name: string; patterns: RegExp[] }> = [
  { name: 'React', patterns: [/react(?:\.min)?\.js/i, /__REACT/i] },
  { name: 'Next.js', patterns: [/__NEXT_DATA__/i, /next\/static/i] },
  { name: 'Vue.js', patterns: [/vue(?:\.min)?\.js/i, /__vue_/i] },
  { name: 'Angular', patterns: [/angular(?:\.min)?\.js/i, /ng-version/i] },
  { name: 'jQuery', patterns: [/jquery(?:\.min)?\.js/i] },
  { name: 'WordPress', patterns: [/wp-content/i, /wp-includes/i] },
  { name: 'Shopify', patterns: [/cdn\.shopify\.com/i, /shopify\.com\/s\//i] },
  { name: 'Wix', patterns: [/static\.wixstatic\.com/i] },
  { name: 'Squarespace', patterns: [/squarespace\.com/i] },
  { name: 'Webflow', patterns: [/webflow\.com/i] },
  { name: 'HubSpot', patterns: [/hubspot\.com/i, /hs-scripts/i] },
  { name: 'Salesforce', patterns: [/salesforce\.com/i, /force\.com/i] },
  { name: 'Stripe', patterns: [/stripe\.com\/v\d/i] },
  { name: 'Intercom', patterns: [/intercom\.io/i, /intercomSettings/i] },
  { name: 'Zendesk', patterns: [/zendesk\.com/i, /zopim/i] },
  { name: 'Google Analytics', patterns: [/google-analytics\.com/i, /gtag\(/i] },
  { name: 'Hotjar', patterns: [/hotjar\.com/i] },
  { name: 'Cloudflare', patterns: [/cloudflare/i] },
  { name: 'AWS', patterns: [/amazonaws\.com/i, /aws\.amazon\.com/i] },
  { name: 'Vercel', patterns: [/vercel\.com/i, /\.vercel\.app/i] },
];

export async function detectTechStack(websiteUrl: string): Promise<TechResult> {
  try {
    const url = websiteUrl.startsWith('http') ? websiteUrl : `https://${websiteUrl}`;
    const response = await axios.get(url, {
      timeout: 10000,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BDCRMBot/1.0)' },
      maxRedirects: 3,
    });

    const html: string = response.data ?? '';
    const headers = response.headers;

    const detected: string[] = [];

    // Check response headers
    const powered = headers['x-powered-by'] ?? '';
    if (powered) detected.push(powered);

    const generator = (html.match(/<meta[^>]+name=["']generator["'][^>]+content=["']([^"']+)["']/i) ?? [])[1];
    if (generator) detected.push(generator);

    // Check script patterns
    for (const { name, patterns } of PATTERNS) {
      if (patterns.some((p) => p.test(html))) {
        if (!detected.includes(name)) detected.push(name);
      }
    }

    return { techs: detected.slice(0, 10) };
  } catch (err: any) {
    return { techs: [], error: err.message };
  }
}
