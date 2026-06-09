import { req, registerAndLogin, TestCtx } from '../helpers';

let ctx: TestCtx;

beforeAll(async () => { ctx = await registerAndLogin(); });

describe('BILLING', () => {
  describe('GET /billing/plans', () => {
    it('returns available plans', async () => {
      const r = await req('GET', '/api/v1/billing/plans', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('returns 401 without token', async () => {
      const r = await req('GET', '/api/v1/billing/plans');
      expect(r.status).toBe(401);
    });
  });

  describe('GET /billing/status', () => {
    it('returns current billing status', async () => {
      const r = await req('GET', '/api/v1/billing/status', { token: ctx.token });
      expect(r.status).toBe(200);
      expect(r.body.plan).toBeDefined();
    });
  });

  describe('POST /billing/upgrade', () => {
    it('rejects missing plan', async () => {
      const r = await req('POST', '/api/v1/billing/upgrade', {
        token: ctx.token,
        body: {},
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/billing/upgrade', {
        body: { plan: 'pro' },
      });
      expect(r.status).toBe(401);
    });
  });
});
