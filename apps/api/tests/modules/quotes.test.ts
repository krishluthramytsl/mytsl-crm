import { req, registerAndLogin, uid, TestCtx } from '../helpers';

let ctx: TestCtx;
let leadId: string;
let quoteId: string;

beforeAll(async () => {
  ctx = await registerAndLogin();
  const lead = await req('POST', '/api/v1/leads', {
    token: ctx.token,
    body: { firstName: 'Quote', lastName: 'Lead', email: `ql-${uid()}@test.com` },
  });
  leadId = lead.body.id;
});

describe('QUOTES', () => {
  describe('POST /quotes — create', () => {
    it('creates quote with all fields', async () => {
      const r = await req('POST', '/api/v1/quotes', {
        token: ctx.token,
        body: {
          leadId,
          title: 'Enterprise Proposal',
          items: [
            { description: 'CRM License', qty: 10, rate: 999, amount: 9990 },
            { description: 'Onboarding', qty: 1, rate: 5000, amount: 5000 },
          ],
          taxRate: 18,
          currency: 'INR',
          notes: 'Valid for 30 days',
        },
      });
      expect(r.status).toBe(201);
      expect(r.body.id).toBeDefined();
      quoteId = r.body.id;
    });

    it('creates quote with single item', async () => {
      const r = await req('POST', '/api/v1/quotes', {
        token: ctx.token,
        body: { leadId, title: 'Simple Quote', items: [{ description: 'Basic', qty: 1, rate: 100, amount: 100 }] },
      });
      expect(r.status).toBe(201);
    });

    it('rejects missing leadId', async () => {
      const r = await req('POST', '/api/v1/quotes', {
        token: ctx.token,
        body: { title: 'No Lead', items: [] },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('rejects empty items array', async () => {
      const r = await req('POST', '/api/v1/quotes', {
        token: ctx.token,
        body: { leadId, title: 'Empty Items', items: [] },
      });
      expect(r.status).toBe(422);
    });

    it('rejects missing title', async () => {
      const r = await req('POST', '/api/v1/quotes', {
        token: ctx.token,
        body: { leadId, items: [{ description: 'X', qty: 1, rate: 10, amount: 10 }] },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/quotes', {
        body: { leadId, title: 'Unauth', items: [] },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('GET /quotes — list', () => {
    it('lists all quotes', async () => {
      const r = await req('GET', '/api/v1/quotes', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('filters quotes by leadId', async () => {
      const r = await req('GET', `/api/v1/quotes?leadId=${leadId}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });

  describe('GET /quotes/stats', () => {
    it('returns quote statistics', async () => {
      const r = await req('GET', '/api/v1/quotes/stats', { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });

  describe('GET /quotes/:id', () => {
    it('returns quote by ID', async () => {
      const r = await req('GET', `/api/v1/quotes/${quoteId}`, { token: ctx.token });
      expect(r.status).toBe(200);
      expect(r.body.id).toBe(quoteId);
    });

    it('returns 404 for unknown ID', async () => {
      const r = await req('GET', '/api/v1/quotes/unknown-q', { token: ctx.token });
      expect(r.status).toBe(404);
    });
  });

  describe('PUT /quotes/:id — update', () => {
    it('updates quote notes', async () => {
      const r = await req('PUT', `/api/v1/quotes/${quoteId}`, {
        token: ctx.token,
        body: { notes: 'Updated notes. Valid for 60 days.' },
      });
      expect(r.status).toBe(200);
    });
  });

  describe('PUT /quotes/:id/status', () => {
    it('updates quote status to sent', async () => {
      const r = await req('PUT', `/api/v1/quotes/${quoteId}/status`, {
        token: ctx.token,
        body: { status: 'sent' },
      });
      expect(r.status).toBe(200);
    });

    it('updates quote status to accepted', async () => {
      const r = await req('PUT', `/api/v1/quotes/${quoteId}/status`, {
        token: ctx.token,
        body: { status: 'accepted' },
      });
      expect(r.status).toBe(200);
    });
  });

  describe('DELETE /quotes/:id', () => {
    it('deletes a quote', async () => {
      const q = await req('POST', '/api/v1/quotes', {
        token: ctx.token,
        body: { leadId, title: `Del-${uid()}`, items: [{ description: 'X', qty: 1, rate: 1, amount: 1 }] },
      });
      const r = await req('DELETE', `/api/v1/quotes/${q.body.id}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });
});
