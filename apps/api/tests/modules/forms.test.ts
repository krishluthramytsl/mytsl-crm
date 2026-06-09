import { req, registerAndLogin, uid, TestCtx } from '../helpers';

let ctx: TestCtx;
let formId: string;

beforeAll(async () => { ctx = await registerAndLogin(); });

describe('FORMS', () => {
  describe('POST /forms — create', () => {
    it('creates a form', async () => {
      const r = await req('POST', '/api/v1/forms', {
        token: ctx.token,
        body: {
          name: `Form-${uid()}`,
          fields: [
            { name: 'firstName', label: 'First Name', type: 'text', required: true, leadField: 'firstName' },
            { name: 'lastName', label: 'Last Name', type: 'text', required: true, leadField: 'lastName' },
            { name: 'email', label: 'Email', type: 'email', required: true, leadField: 'email' },
            { name: 'company', label: 'Company', type: 'text', required: false, leadField: 'company' },
          ],
        },
      });
      expect(r.status).toBe(201);
      expect(r.body.id).toBeDefined();
      formId = r.body.id;
    });

    it('rejects missing name', async () => {
      const r = await req('POST', '/api/v1/forms', {
        token: ctx.token,
        body: { fields: [] },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/forms', {
        body: { name: 'Unauth', fields: [] },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('GET /forms — list', () => {
    it('lists all forms', async () => {
      const r = await req('GET', '/api/v1/forms', { token: ctx.token });
      expect(r.status).toBe(200);
      expect(Array.isArray(r.body)).toBe(true);
    });
  });

  describe('GET /forms/:id', () => {
    it('returns form by ID', async () => {
      const r = await req('GET', `/api/v1/forms/${formId}`, { token: ctx.token });
      expect(r.status).toBe(200);
      expect(r.body.id).toBe(formId);
    });
  });

  describe('POST /forms/:formId/submit (public)', () => {
    it('submits a form and creates a lead', async () => {
      const r = await req('POST', `/api/v1/forms/${formId}/submit`, {
        body: {
          firstName: 'Form',
          lastName: 'Submitter',
          email: `submit-${uid()}@test.com`,
          company: 'Test Co',
        },
      });
      expect(r.status).toBe(200);
    });

    it('returns 404 for unknown form ID', async () => {
      const r = await req('POST', '/api/v1/forms/unknown-form-id/submit', {
        body: { firstName: 'Test' },
      });
      expect(r.status).toBe(404);
    });
  });

  describe('DELETE /forms/:id', () => {
    it('deletes a form', async () => {
      const f = await req('POST', '/api/v1/forms', {
        token: ctx.token,
        body: { name: `Del-${uid()}`, fields: [] },
      });
      const r = await req('DELETE', `/api/v1/forms/${f.body.id}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });
});
