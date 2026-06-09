import { req, registerAndLogin, TestCtx } from '../helpers';

let ctx: TestCtx;

beforeAll(async () => { ctx = await registerAndLogin(); });

describe('WEBHOOKS', () => {
  describe('GET /webhooks/config', () => {
    it('gets webhook config', async () => {
      const r = await req('GET', '/api/v1/webhooks/config', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('returns 401 without token', async () => {
      const r = await req('GET', '/api/v1/webhooks/config');
      expect(r.status).toBe(401);
    });
  });

  describe('PUT /webhooks/config', () => {
    it('updates webhook config with URL and events', async () => {
      const r = await req('PUT', '/api/v1/webhooks/config', {
        token: ctx.token,
        body: {
          url: 'http://localhost:4000/health',
          secret: 'mysecret123',
          events: ['lead.created', 'deal.stage_changed'],
        },
      });
      expect(r.status).toBe(200);
    });

    it('returns 422 when URL is empty', async () => {
      const r = await req('PUT', '/api/v1/webhooks/config', {
        token: ctx.token,
        body: { url: '', events: [] },
      });
      expect(r.status).toBe(422);
    });
  });

  describe('POST /webhooks/test', () => {
    it('sends a test webhook or returns graceful response', async () => {
      // Set a local URL so no outbound network call is needed
      await req('PUT', '/api/v1/webhooks/config', {
        token: ctx.token,
        body: { url: 'http://localhost:4000/health', events: ['test'] },
      });
      const r = await req('POST', '/api/v1/webhooks/test', { token: ctx.token });
      expect([200, 202, 400, 503]).toContain(r.status);
    });
  });
});
