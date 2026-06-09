import { req, registerAndLogin, uid, TestCtx } from '../helpers';

let ctx: TestCtx;

beforeAll(async () => {
  ctx = await registerAndLogin();
  // seed a lead so contacts are created
  await req('POST', '/api/v1/leads', {
    token: ctx.token,
    body: {
      firstName: 'ContactTest',
      lastName: 'Person',
      email: `contact-${uid()}@test.com`,
      company: 'ContactCorp',
    },
  });
});

describe('CONTACTS', () => {
  describe('GET /contacts — list', () => {
    it('lists contacts', async () => {
      const r = await req('GET', '/api/v1/contacts', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('searches contacts', async () => {
      const r = await req('GET', '/api/v1/contacts?search=ContactTest', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('paginates', async () => {
      const r = await req('GET', '/api/v1/contacts?page=1&limit=5', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('returns 401 without token', async () => {
      const r = await req('GET', '/api/v1/contacts');
      expect(r.status).toBe(401);
    });
  });
});
