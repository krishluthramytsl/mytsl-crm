import { req, registerAndLogin, TestCtx } from '../helpers';

let ctx: TestCtx;

beforeAll(async () => { ctx = await registerAndLogin(); });

describe('DASHBOARD', () => {
  describe('GET /dashboard', () => {
    it('returns dashboard metrics', async () => {
      const r = await req('GET', '/api/v1/dashboard', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('returns 401 without token', async () => {
      const r = await req('GET', '/api/v1/dashboard');
      expect(r.status).toBe(401);
    });
  });
});
