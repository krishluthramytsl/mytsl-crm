import { req, registerAndLogin, uid, TestCtx } from '../helpers';

let ctx: TestCtx;

beforeAll(async () => {
  ctx = await registerAndLogin();
  // seed some leads with company names so company records are created
  await req('POST', '/api/v1/leads', {
    token: ctx.token,
    body: { firstName: 'CompLead', company: `TechCorp-${uid()}` },
  });
});

describe('COMPANIES', () => {
  describe('GET /companies — list', () => {
    it('lists companies', async () => {
      const r = await req('GET', '/api/v1/companies', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('searches companies', async () => {
      const r = await req('GET', '/api/v1/companies?search=Tech', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('filters by industry', async () => {
      const r = await req('GET', '/api/v1/companies?industry=Technology', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('paginates', async () => {
      const r = await req('GET', '/api/v1/companies?page=1&limit=10', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('returns 401 without token', async () => {
      const r = await req('GET', '/api/v1/companies');
      expect(r.status).toBe(401);
    });
  });
});
