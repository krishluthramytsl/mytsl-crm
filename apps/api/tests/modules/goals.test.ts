import { req, registerAndLogin, TestCtx } from '../helpers';

let ctx: TestCtx;
let goalId: string;

beforeAll(async () => { ctx = await registerAndLogin(); });

describe('GOALS', () => {
  describe('POST /goals — create', () => {
    it('creates a revenue goal', async () => {
      const r = await req('POST', '/api/v1/goals', {
        token: ctx.token,
        body: {
          userId: ctx.userId,
          type: 'revenue',
          targetValue: 500000,
          period: '2026-07',
        },
      });
      expect(r.status).toBe(201);
      expect(r.body.id).toBeDefined();
      goalId = r.body.id;
    });

    it('creates a leads goal', async () => {
      const r = await req('POST', '/api/v1/goals', {
        token: ctx.token,
        body: { userId: ctx.userId, type: 'leads', targetValue: 100, period: '2026-07' },
      });
      expect(r.status).toBe(201);
    });

    it('rejects missing userId', async () => {
      const r = await req('POST', '/api/v1/goals', {
        token: ctx.token,
        body: { type: 'revenue', targetValue: 100, period: '2026-07' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('rejects missing type', async () => {
      const r = await req('POST', '/api/v1/goals', {
        token: ctx.token,
        body: { userId: ctx.userId, targetValue: 100, period: '2026-07' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/goals', {
        body: { userId: ctx.userId, type: 'revenue', targetValue: 100, period: '2026-07' },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('GET /goals — list', () => {
    it('lists goals', async () => {
      const r = await req('GET', '/api/v1/goals', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('filters by period', async () => {
      const r = await req('GET', '/api/v1/goals?period=2026-Q3', { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });

  describe('GET /goals/with-actuals', () => {
    it('returns goals with computed actuals', async () => {
      const r = await req('GET', '/api/v1/goals/with-actuals', { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });

  describe('DELETE /goals/:id', () => {
    it('deletes a goal', async () => {
      const g = await req('POST', '/api/v1/goals', {
        token: ctx.token,
        body: { userId: ctx.userId, type: 'deals', targetValue: 20, period: '2026-10' },
      });
      const r = await req('DELETE', `/api/v1/goals/${g.body.id}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });
});
