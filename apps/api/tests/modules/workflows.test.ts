import { req, registerAndLogin, uid, TestCtx } from '../helpers';

let ctx: TestCtx;
let workflowId: string;
let leadId: string;

beforeAll(async () => {
  ctx = await registerAndLogin();
  const lead = await req('POST', '/api/v1/leads', {
    token: ctx.token,
    body: { firstName: 'Wf', lastName: 'Lead', email: `wflead-${uid()}@test.com` },
  });
  leadId = lead.body.id;
});

describe('WORKFLOWS', () => {
  describe('POST /workflows — create', () => {
    it('creates workflow with trigger and action nodes', async () => {
      const r = await req('POST', '/api/v1/workflows', {
        token: ctx.token,
        body: {
          name: `WF-${uid()}`,
          nodes: [
            { id: 'n1', type: 'trigger', data: { trigger: 'lead_created' }, position: { x: 0, y: 0 } },
            { id: 'n2', type: 'action', data: { action: 'send_email', templateId: 'tmpl1' }, position: { x: 200, y: 0 } },
          ],
          edges: [{ id: 'e1', source: 'n1', target: 'n2' }],
        },
      });
      expect(r.status).toBe(201);
      expect(r.body.id).toBeDefined();
      workflowId = r.body.id;
    });

    it('creates minimal workflow with empty nodes', async () => {
      const r = await req('POST', '/api/v1/workflows', {
        token: ctx.token,
        body: { name: `MinWF-${uid()}`, nodes: [], edges: [] },
      });
      expect(r.status).toBe(201);
    });

    it('rejects missing name', async () => {
      const r = await req('POST', '/api/v1/workflows', {
        token: ctx.token,
        body: { nodes: [], edges: [] },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/workflows', {
        body: { name: 'Unauth', nodes: [], edges: [] },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('GET /workflows — list', () => {
    it('lists all workflows', async () => {
      const r = await req('GET', '/api/v1/workflows', { token: ctx.token });
      expect(r.status).toBe(200);
      expect(Array.isArray(r.body)).toBe(true);
    });
  });

  describe('GET /workflows/:id', () => {
    it('returns workflow by ID', async () => {
      const r = await req('GET', `/api/v1/workflows/${workflowId}`, { token: ctx.token });
      expect(r.status).toBe(200);
      expect(r.body.id).toBe(workflowId);
    });

    it('returns 404 for unknown ID', async () => {
      const r = await req('GET', '/api/v1/workflows/unknown-wf', { token: ctx.token });
      expect(r.status).toBe(404);
    });
  });

  describe('PUT /workflows/:id — update', () => {
    it('updates workflow name', async () => {
      const r = await req('PUT', `/api/v1/workflows/${workflowId}`, {
        token: ctx.token,
        body: { name: 'Updated WF' },
      });
      expect(r.status).toBe(200);
    });
  });

  describe('GET /workflows/:id/executions', () => {
    it('lists workflow executions', async () => {
      const r = await req('GET', `/api/v1/workflows/${workflowId}/executions`, {
        token: ctx.token,
      });
      expect(r.status).toBe(200);
    });
  });

  describe('DELETE /workflows/:id', () => {
    it('deletes a workflow', async () => {
      const w = await req('POST', '/api/v1/workflows', {
        token: ctx.token,
        body: { name: `Del-${uid()}`, nodes: [], edges: [] },
      });
      const r = await req('DELETE', `/api/v1/workflows/${w.body.id}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });
});
