import { req, registerAndLogin, uid, TestCtx } from '../helpers';

let ctx: TestCtx;
let templateId: string;

beforeAll(async () => { ctx = await registerAndLogin(); });

describe('TEMPLATES', () => {
  describe('POST /templates — create', () => {
    it('creates template with all fields', async () => {
      const r = await req('POST', '/api/v1/templates', {
        token: ctx.token,
        body: {
          name: `Template-${uid()}`,
          subject: 'Hello {{firstName}}',
          body: '<p>Hi {{firstName}}, welcome to {{company}}!</p>',
          tags: ['onboarding', 'welcome'],
        },
      });
      expect(r.status).toBe(201);
      expect(r.body.id).toBeDefined();
      templateId = r.body.id;
    });

    it('rejects missing name', async () => {
      const r = await req('POST', '/api/v1/templates', {
        token: ctx.token,
        body: { subject: 'Hi', body: 'Content' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('rejects missing subject', async () => {
      const r = await req('POST', '/api/v1/templates', {
        token: ctx.token,
        body: { name: 'T', body: 'Content' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('rejects missing body', async () => {
      const r = await req('POST', '/api/v1/templates', {
        token: ctx.token,
        body: { name: 'T', subject: 'S' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/templates', {
        body: { name: 'T', subject: 'S', body: 'B' },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('GET /templates — list', () => {
    it('lists all templates', async () => {
      const r = await req('GET', '/api/v1/templates', { token: ctx.token });
      expect(r.status).toBe(200);
      expect(Array.isArray(r.body)).toBe(true);
    });
  });

  describe('GET /templates/:id', () => {
    it('returns template by ID', async () => {
      const r = await req('GET', `/api/v1/templates/${templateId}`, { token: ctx.token });
      expect(r.status).toBe(200);
      expect(r.body.id).toBe(templateId);
    });

    it('returns 404 for unknown ID', async () => {
      const r = await req('GET', '/api/v1/templates/unknown-tmpl', { token: ctx.token });
      expect(r.status).toBe(404);
    });
  });

  describe('PUT /templates/:id — update', () => {
    it('updates template fields', async () => {
      const r = await req('PUT', `/api/v1/templates/${templateId}`, {
        token: ctx.token,
        body: { name: 'Updated Template', subject: 'New Subject' },
      });
      expect(r.status).toBe(200);
      expect(r.body.name).toBe('Updated Template');
    });
  });

  describe('DELETE /templates/:id', () => {
    it('deletes a template', async () => {
      const t = await req('POST', '/api/v1/templates', {
        token: ctx.token,
        body: { name: `Del-${uid()}`, subject: 'S', body: 'B' },
      });
      const r = await req('DELETE', `/api/v1/templates/${t.body.id}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });
});
