import { req, registerAndLogin, uid, TestCtx } from '../helpers';

let ctx: TestCtx;
let leadId: string;
let dealId: string;

beforeAll(async () => {
  ctx = await registerAndLogin();
  const lead = await req('POST', '/api/v1/leads', {
    token: ctx.token,
    body: { firstName: 'Deal', lastName: 'Lead', email: `deallead-${uid()}@test.com`, company: 'Corp' },
  });
  leadId = lead.body.id;
});

describe('DEALS', () => {
  describe('POST /deals — create', () => {
    it('creates deal with all fields', async () => {
      const r = await req('POST', '/api/v1/deals', {
        token: ctx.token,
        body: {
          leadId,
          title: 'Enterprise Deal',
          value: 50000,
          currency: 'INR',
          stage: 'discovery',
          probability: 40,
          expectedCloseDate: '2026-12-31',
          assignedTo: ctx.userId,
        },
      });
      expect(r.status).toBe(201);
      expect(r.body.id).toBeDefined();
      dealId = r.body.id;
    });

    it('creates deal with minimal fields', async () => {
      const r = await req('POST', '/api/v1/deals', {
        token: ctx.token,
        body: { leadId, title: 'Mini Deal' },
      });
      expect(r.status).toBe(201);
    });

    it('rejects missing leadId', async () => {
      const r = await req('POST', '/api/v1/deals', {
        token: ctx.token,
        body: { title: 'No Lead Deal' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('rejects missing title', async () => {
      const r = await req('POST', '/api/v1/deals', {
        token: ctx.token,
        body: { leadId },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/deals', {
        body: { leadId, title: 'No Auth' },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('GET /deals — list', () => {
    it('lists all deals', async () => {
      const r = await req('GET', '/api/v1/deals', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('filters by leadId', async () => {
      const r = await req(`GET`, `/api/v1/deals?leadId=${leadId}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('filters by stage', async () => {
      const r = await req('GET', '/api/v1/deals?stage=discovery', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('returns 401 without token', async () => {
      const r = await req('GET', '/api/v1/deals');
      expect(r.status).toBe(401);
    });
  });

  describe('GET /deals/pipeline', () => {
    it('returns pipeline grouped by stage', async () => {
      const r = await req('GET', '/api/v1/deals/pipeline', { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });

  describe('GET /deals/:id', () => {
    it('returns deal by ID', async () => {
      const r = await req('GET', `/api/v1/deals/${dealId}`, { token: ctx.token });
      expect(r.status).toBe(200);
      expect(r.body.id).toBe(dealId);
    });

    it('returns 404 for unknown ID', async () => {
      const r = await req('GET', '/api/v1/deals/unknown-000', { token: ctx.token });
      expect(r.status).toBe(404);
    });
  });

  describe('PUT /deals/:id — update', () => {
    it('updates deal value and stage', async () => {
      const r = await req('PUT', `/api/v1/deals/${dealId}`, {
        token: ctx.token,
        body: { value: 75000, stage: 'proposal' },
      });
      expect(r.status).toBe(200);
      expect(Number(r.body.value)).toBe(75000);
    });
  });

  describe('PUT /deals/:id/stage', () => {
    it('moves deal to new stage', async () => {
      const r = await req('PUT', `/api/v1/deals/${dealId}/stage`, {
        token: ctx.token,
        body: { stage: 'negotiation' },
      });
      expect(r.status).toBe(200);
    });

    it('rejects missing stage', async () => {
      const r = await req('PUT', `/api/v1/deals/${dealId}/stage`, {
        token: ctx.token,
        body: {},
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('DELETE /deals/:id', () => {
    it('deletes a deal', async () => {
      const d = await req('POST', '/api/v1/deals', {
        token: ctx.token,
        body: { leadId, title: 'To Delete' },
      });
      const del = await req('DELETE', `/api/v1/deals/${d.body.id}`, { token: ctx.token });
      expect(del.status).toBe(200);
    });
  });
});
