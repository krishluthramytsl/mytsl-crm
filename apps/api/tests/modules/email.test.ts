import { req, registerAndLogin, uid, TestCtx } from '../helpers';

let ctx: TestCtx;
let leadId: string;
let templateId: string;

beforeAll(async () => {
  ctx = await registerAndLogin();
  const lead = await req('POST', '/api/v1/leads', {
    token: ctx.token,
    body: { firstName: 'Email', lastName: 'Lead', email: `emailtest-${uid()}@test.com` },
  });
  leadId = lead.body.id;

  const tmpl = await req('POST', '/api/v1/templates', {
    token: ctx.token,
    body: { name: `ETmpl-${uid()}`, subject: 'Hello {{firstName}}', body: '<p>Content</p>' },
  });
  templateId = tmpl.body.id;
});

describe('EMAIL', () => {
  describe('GET /email/stats', () => {
    it('returns email statistics', async () => {
      const r = await req('GET', '/api/v1/email/stats', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('returns 401 without token', async () => {
      const r = await req('GET', '/api/v1/email/stats');
      expect(r.status).toBe(401);
    });
  });

  describe('GET /email/history', () => {
    it('lists email history', async () => {
      const r = await req('GET', '/api/v1/email/history', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('filters by leadId', async () => {
      const r = await req('GET', `/api/v1/email/history?leadId=${leadId}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('paginates', async () => {
      const r = await req('GET', '/api/v1/email/history?page=1', { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });

  describe('GET /email/best-time', () => {
    it('returns best send time for a lead', async () => {
      const r = await req('GET', `/api/v1/email/best-time?leadId=${leadId}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });

  describe('POST /email/send-bulk', () => {
    it('rejects missing leadIds', async () => {
      const r = await req('POST', '/api/v1/email/send-bulk', {
        token: ctx.token,
        body: { templateId, subject: 'Hi', body: 'Content' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('rejects empty leadIds array', async () => {
      const r = await req('POST', '/api/v1/email/send-bulk', {
        token: ctx.token,
        body: { leadIds: [], templateId, subject: 'Hi', body: 'Content' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/email/send-bulk', {
        body: { leadIds: [leadId], subject: 'Hi', body: 'Content' },
      });
      expect(r.status).toBe(401);
    });
  });
});
