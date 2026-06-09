import { req, registerAndLogin, uid, TestCtx } from '../helpers';

let ctx: TestCtx;
let leadId: string;

beforeAll(async () => { ctx = await registerAndLogin(); });

describe('LEADS', () => {
  describe('POST /leads — create', () => {
    it('creates lead with all fields', async () => {
      const r = await req('POST', '/api/v1/leads', {
        token: ctx.token,
        body: {
          firstName: 'John',
          lastName: 'Doe',
          email: `lead-${uid()}@test.com`,
          phone: '+91-9876543210',
          company: 'Acme Ltd',
          title: 'CEO',
          industry: 'Technology',
          source: 'website',
          status: 'new',
          score: 75,
          notes: 'Hot lead from demo',
          website: 'https://acme.com',
          location: 'Mumbai',
          country: 'India',
        },
      });
      expect(r.status).toBe(201);
      expect(r.body.id).toBeDefined();
      leadId = r.body.id;
    });

    it('creates lead with minimum required fields (firstName+lastName+email)', async () => {
      const r = await req('POST', '/api/v1/leads', {
        token: ctx.token,
        body: { firstName: 'Min', lastName: 'Req', email: `minreq-${uid()}@test.com` },
      });
      expect(r.status).toBe(201);
      expect(r.body.id).toBeDefined();
    });

    it('rejects lead missing email AND phone (at least one required)', async () => {
      const r = await req('POST', '/api/v1/leads', {
        token: ctx.token,
        body: { firstName: 'Min', lastName: 'Req' },
      });
      expect(r.status).toBe(422);
    });

    it('rejects missing firstName', async () => {
      const r = await req('POST', '/api/v1/leads', {
        token: ctx.token,
        body: { lastName: 'OnlyLast', email: 'only@last.com' },
      });
      expect(r.status).toBe(422);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/leads', {
        body: { firstName: 'NoAuth' },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('GET /leads — list', () => {
    it('lists leads', async () => {
      const r = await req('GET', '/api/v1/leads', { token: ctx.token });
      expect(r.status).toBe(200);
      expect(Array.isArray(r.body.data)).toBe(true);
      expect(typeof r.body.total).toBe('number');
    });

    it('filters by status', async () => {
      const r = await req('GET', '/api/v1/leads?status=new', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('filters by search query', async () => {
      const r = await req('GET', '/api/v1/leads?search=John', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('paginates results', async () => {
      const r = await req('GET', '/api/v1/leads?page=1&limit=5', { token: ctx.token });
      expect(r.status).toBe(200);
      expect(r.body.data.length).toBeLessThanOrEqual(5);
    });

    it('returns 401 without token', async () => {
      const r = await req('GET', '/api/v1/leads');
      expect(r.status).toBe(401);
    });
  });

  describe('GET /leads/:id — single', () => {
    it('returns lead by ID', async () => {
      const r = await req('GET', `/api/v1/leads/${leadId}`, { token: ctx.token });
      expect(r.status).toBe(200);
      expect(r.body.id).toBe(leadId);
    });

    it('returns 404 for unknown ID', async () => {
      const r = await req('GET', '/api/v1/leads/nonexistent-id-00000', { token: ctx.token });
      expect(r.status).toBe(404);
    });
  });

  describe('PUT /leads/:id — update', () => {
    it('updates lead fields', async () => {
      const r = await req('PUT', `/api/v1/leads/${leadId}`, {
        token: ctx.token,
        body: { firstName: 'Updated', company: 'New Corp', score: 90 },
      });
      expect(r.status).toBe(200);
      expect(r.body.firstName).toBe('Updated');
      expect(r.body.score).toBe(90);
    });

    it('returns 404 for unknown ID', async () => {
      const r = await req('PUT', '/api/v1/leads/unknown-id-xxx', {
        token: ctx.token,
        body: { firstName: 'X' },
      });
      expect(r.status).toBe(404);
    });
  });

  describe('PUT /leads/:id/stage', () => {
    it('updates lead status', async () => {
      const r = await req('PUT', `/api/v1/leads/${leadId}/stage`, {
        token: ctx.token,
        body: { status: 'contacted' },
      });
      expect(r.status).toBe(200);
    });
  });

  describe('GET /leads/stats', () => {
    it('returns lead statistics', async () => {
      const r = await req('GET', '/api/v1/leads/stats', { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });

  describe('POST /leads/bulk', () => {
    it('bulk assigns leads', async () => {
      const r = await req('POST', '/api/v1/leads/bulk', {
        token: ctx.token,
        body: { action: 'assign', ids: [leadId], assignedTo: ctx.userId },
      });
      expect(r.status).toBe(200);
    });

    it('bulk updates status', async () => {
      const r = await req('POST', '/api/v1/leads/bulk', {
        token: ctx.token,
        body: { action: 'status', ids: [leadId], status: 'qualified' },
      });
      expect(r.status).toBe(200);
    });

    it('rejects missing action', async () => {
      const r = await req('POST', '/api/v1/leads/bulk', {
        token: ctx.token,
        body: { ids: [leadId] },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('DELETE /leads/:id', () => {
    it('soft-deletes a lead', async () => {
      const created = await req('POST', '/api/v1/leads', {
        token: ctx.token,
        body: { firstName: 'ToDelete', lastName: 'Me', email: `del-${uid()}@test.com` },
      });
      const del = await req('DELETE', `/api/v1/leads/${created.body.id}`, {
        token: ctx.token,
      });
      expect(del.status).toBe(200);

      const get = await req('GET', `/api/v1/leads/${created.body.id}`, {
        token: ctx.token,
      });
      expect(get.status).toBe(404);
    });
  });
});
