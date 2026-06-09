import { req, registerAndLogin, TestCtx } from '../helpers';

let ctx: TestCtx;

beforeAll(async () => { ctx = await registerAndLogin(); });

describe('SCRAPER', () => {
  describe('POST /scraper/maps', () => {
    it('rejects missing keyword', async () => {
      const r = await req('POST', '/api/v1/scraper/maps', {
        token: ctx.token,
        body: { city: 'Mumbai', maxResults: 5 },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('rejects missing city', async () => {
      const r = await req('POST', '/api/v1/scraper/maps', {
        token: ctx.token,
        body: { keyword: 'restaurants', maxResults: 5 },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/scraper/maps', {
        body: { keyword: 'restaurants', city: 'Mumbai' },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('POST /scraper/website', () => {
    it('rejects missing url', async () => {
      const r = await req('POST', '/api/v1/scraper/website', {
        token: ctx.token,
        body: {},
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/scraper/website', {
        body: { url: 'https://example.com' },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('POST /scraper/find-email', () => {
    it('rejects missing firstName', async () => {
      const r = await req('POST', '/api/v1/scraper/find-email', {
        token: ctx.token,
        body: { lastName: 'Doe', domain: 'example.com' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('rejects missing domain', async () => {
      const r = await req('POST', '/api/v1/scraper/find-email', {
        token: ctx.token,
        body: { firstName: 'John', lastName: 'Doe' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('GET /scraper/jobs', () => {
    it('lists scraper job history', async () => {
      const r = await req('GET', '/api/v1/scraper/jobs', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('returns 401 without token', async () => {
      const r = await req('GET', '/api/v1/scraper/jobs');
      expect(r.status).toBe(401);
    });
  });
});
