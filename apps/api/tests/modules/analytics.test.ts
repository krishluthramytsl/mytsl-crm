import { req, registerAndLogin, TestCtx } from '../helpers';

let ctx: TestCtx;

beforeAll(async () => { ctx = await registerAndLogin(); });

describe('ANALYTICS', () => {
  const endpoints = [
    '/api/v1/analytics/conversion-funnel',
    '/api/v1/analytics/source-performance',
    '/api/v1/analytics/team-performance',
    '/api/v1/analytics/activity-breakdown',
    '/api/v1/analytics/revenue-by-month',
    '/api/v1/analytics/revenue-forecast',
  ];

  endpoints.forEach((endpoint) => {
    it(`GET ${endpoint} returns 200`, async () => {
      const r = await req('GET', endpoint, { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it(`GET ${endpoint} returns 401 without token`, async () => {
      const r = await req('GET', endpoint);
      expect(r.status).toBe(401);
    });
  });
});
