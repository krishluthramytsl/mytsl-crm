import { req, registerAndLogin, uid, TestCtx } from '../helpers';

let ctx: TestCtx;
let leadId: string;
let fieldDefId: string;

beforeAll(async () => {
  ctx = await registerAndLogin();
  const lead = await req('POST', '/api/v1/leads', {
    token: ctx.token,
    body: { firstName: 'CF', lastName: 'Lead', email: `cflead-${uid()}@test.com` },
  });
  leadId = lead.body.id;
});

describe('CUSTOM FIELDS', () => {
  describe('POST /custom-fields/defs — create definition', () => {
    it('creates a text custom field', async () => {
      const n = `cf_text_${uid()}`;
      const r = await req('POST', '/api/v1/custom-fields/defs', {
        token: ctx.token,
        body: { name: n, label: `CF Text ${n}`, type: 'text', isRequired: false },
      });
      expect(r.status).toBe(201);
      expect(r.body.id ?? r.body.data?.id).toBeDefined();
      fieldDefId = r.body.id ?? r.body.data?.id;
    });

    it('creates a number custom field', async () => {
      const n = `cf_num_${uid()}`;
      const r = await req('POST', '/api/v1/custom-fields/defs', {
        token: ctx.token,
        body: { name: n, label: `CF Number ${n}`, type: 'number', isRequired: false },
      });
      expect(r.status).toBe(201);
    });

    it('creates a select custom field with options', async () => {
      const n = `cf_sel_${uid()}`;
      const r = await req('POST', '/api/v1/custom-fields/defs', {
        token: ctx.token,
        body: {
          name: n,
          label: `CF Select ${n}`,
          type: 'select',
          options: ['Option A', 'Option B', 'Option C'],
          isRequired: false,
        },
      });
      expect(r.status).toBe(201);
    });

    it('rejects missing name and label', async () => {
      const r = await req('POST', '/api/v1/custom-fields/defs', {
        token: ctx.token,
        body: { type: 'text' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/custom-fields/defs', {
        body: { label: 'Unauth', type: 'text' },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('GET /custom-fields/defs — list', () => {
    it('lists field definitions', async () => {
      const r = await req('GET', '/api/v1/custom-fields/defs', { token: ctx.token });
      expect(r.status).toBe(200);
      expect(Array.isArray(r.body.defs ?? r.body)).toBe(true);
    });
  });

  describe('GET /custom-fields/leads/:leadId — get values', () => {
    it('gets custom field values for a lead', async () => {
      const r = await req('GET', `/api/v1/custom-fields/leads/${leadId}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });

  describe('PUT /custom-fields/leads/:leadId — set values', () => {
    it('sets custom field values for a lead', async () => {
      const r = await req('PUT', `/api/v1/custom-fields/leads/${leadId}`, {
        token: ctx.token,
        body: { values: { [fieldDefId]: 'custom value' } },
      });
      expect(r.status).toBe(200);
    });
  });

  describe('PUT /custom-fields/defs/:id — update', () => {
    it('updates a custom field definition', async () => {
      const r = await req('PUT', `/api/v1/custom-fields/defs/${fieldDefId}`, {
        token: ctx.token,
        body: { label: 'Updated Label' },
      });
      expect(r.status).toBe(200);
    });
  });

  describe('DELETE /custom-fields/defs/:id', () => {
    it('deletes a custom field definition', async () => {
      const n = `cf_del_${uid()}`;
      const def = await req('POST', '/api/v1/custom-fields/defs', {
        token: ctx.token,
        body: { name: n, label: `Del ${n}`, type: 'text' },
      });
      const r = await req('DELETE', `/api/v1/custom-fields/defs/${def.body.id}`, {
        token: ctx.token,
      });
      expect(r.status).toBe(200);
    });
  });
});
