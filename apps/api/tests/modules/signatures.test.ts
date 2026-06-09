import { req, registerAndLogin, uid, TestCtx } from '../helpers';

let ctx: TestCtx;
let leadId: string;
let sigId: string;

beforeAll(async () => {
  ctx = await registerAndLogin();
  const lead = await req('POST', '/api/v1/leads', {
    token: ctx.token,
    body: { firstName: 'Sig', lastName: 'Lead', email: `sig-${uid()}@test.com` },
  });
  leadId = lead.body.id;
});

describe('SIGNATURES', () => {
  describe('POST /signatures — create', () => {
    it('creates signature request', async () => {
      const r = await req('POST', '/api/v1/signatures', {
        token: ctx.token,
        body: {
          leadId,
          title: 'Service Agreement',
          signerName: 'John Doe',
          signerEmail: `signer-${uid()}@test.com`,
        },
      });
      expect(r.status).toBe(201);
      expect(r.body.id).toBeDefined();
      sigId = r.body.id;
    });

    it('rejects missing leadId', async () => {
      const r = await req('POST', '/api/v1/signatures', {
        token: ctx.token,
        body: { title: 'No Lead', signerName: 'A', signerEmail: 'a@b.com' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('rejects missing title', async () => {
      const r = await req('POST', '/api/v1/signatures', {
        token: ctx.token,
        body: { leadId, signerName: 'A', signerEmail: 'a@b.com' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('rejects missing signerEmail', async () => {
      const r = await req('POST', '/api/v1/signatures', {
        token: ctx.token,
        body: { leadId, title: 'T', signerName: 'A' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/signatures', {
        body: { leadId, title: 'T', signerName: 'A', signerEmail: 'a@b.com' },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('GET /signatures — list', () => {
    it('lists signature requests', async () => {
      const r = await req('GET', '/api/v1/signatures', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('filters by leadId', async () => {
      const r = await req('GET', `/api/v1/signatures?leadId=${leadId}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });

  describe('GET /signatures/stats', () => {
    it('returns signature statistics', async () => {
      const r = await req('GET', '/api/v1/signatures/stats', { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });

  describe('GET /signatures/:id', () => {
    it('returns signature request by ID', async () => {
      const r = await req('GET', `/api/v1/signatures/${sigId}`, { token: ctx.token });
      expect(r.status).toBe(200);
      expect(r.body.id).toBe(sigId);
    });

    it('returns 404 for unknown ID', async () => {
      const r = await req('GET', '/api/v1/signatures/unknown-sig', { token: ctx.token });
      expect(r.status).toBe(404);
    });
  });

  describe('DELETE /signatures/:id', () => {
    it('deletes a signature request', async () => {
      const s = await req('POST', '/api/v1/signatures', {
        token: ctx.token,
        body: { leadId, title: `Del-${uid()}`, signerName: 'Test User', signerEmail: `del-${uid()}@t.com` },
      });
      const r = await req('DELETE', `/api/v1/signatures/${s.body.id}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });
});
