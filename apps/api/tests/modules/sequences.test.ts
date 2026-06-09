import { req, registerAndLogin, uid, TestCtx } from '../helpers';

let ctx: TestCtx;
let sequenceId: string;
let leadId: string;

beforeAll(async () => {
  ctx = await registerAndLogin();
  const lead = await req('POST', '/api/v1/leads', {
    token: ctx.token,
    body: { firstName: 'Seq', lastName: 'Lead', email: `seq-${uid()}@test.com` },
  });
  leadId = lead.body.id;
});

describe('SEQUENCES', () => {
  describe('POST /sequences — create', () => {
    it('creates sequence with email and wait steps', async () => {
      const r = await req('POST', '/api/v1/sequences', {
        token: ctx.token,
        body: {
          name: `Seq-${uid()}`,
          steps: [
            { id: 's1', type: 'email', subject: 'Welcome!', body: 'Hi {{firstName}}' },
            { id: 's2', type: 'wait', days: 3 },
            { id: 's3', type: 'email', subject: 'Follow-up', body: 'Still interested?' },
          ],
        },
      });
      expect(r.status).toBe(201);
      expect(r.body.id).toBeDefined();
      sequenceId = r.body.id;
    });

    it('rejects sequence with no steps', async () => {
      const r = await req('POST', '/api/v1/sequences', {
        token: ctx.token,
        body: { name: `Empty-${uid()}`, steps: [] },
      });
      expect(r.status).toBe(422);
    });

    it('rejects missing name', async () => {
      const r = await req('POST', '/api/v1/sequences', {
        token: ctx.token,
        body: { steps: [] },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/sequences', {
        body: { name: 'Unauth', steps: [] },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('GET /sequences — list', () => {
    it('lists all sequences', async () => {
      const r = await req('GET', '/api/v1/sequences', { token: ctx.token });
      expect(r.status).toBe(200);
      expect(Array.isArray(r.body)).toBe(true);
    });
  });

  describe('GET /sequences/:id', () => {
    it('returns sequence by ID', async () => {
      const r = await req('GET', `/api/v1/sequences/${sequenceId}`, { token: ctx.token });
      expect(r.status).toBe(200);
      expect(r.body.id).toBe(sequenceId);
    });

    it('returns 404 for unknown ID', async () => {
      const r = await req('GET', '/api/v1/sequences/unknown-seq', { token: ctx.token });
      expect(r.status).toBe(404);
    });
  });

  describe('PUT /sequences/:id — update', () => {
    it('updates sequence name', async () => {
      const r = await req('PUT', `/api/v1/sequences/${sequenceId}`, {
        token: ctx.token,
        body: { name: 'Updated Sequence' },
      });
      expect(r.status).toBe(200);
      expect(r.body.name).toBe('Updated Sequence');
    });
  });

  describe('POST /sequences/:id/enroll', () => {
    it('enrolls a lead in the sequence', async () => {
      const r = await req('POST', `/api/v1/sequences/${sequenceId}/enroll`, {
        token: ctx.token,
        body: { leadIds: [leadId] },
      });
      expect(r.status).toBe(200);
    });

    it('rejects empty leadIds', async () => {
      const r = await req('POST', `/api/v1/sequences/${sequenceId}/enroll`, {
        token: ctx.token,
        body: { leadIds: [] },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('GET /sequences/:id/enrollments', () => {
    it('lists enrollments for sequence', async () => {
      const r = await req('GET', `/api/v1/sequences/${sequenceId}/enrollments`, {
        token: ctx.token,
      });
      expect(r.status).toBe(200);
    });
  });

  describe('POST /sequences/:id/unenroll/:leadId', () => {
    it('unenrolls a lead', async () => {
      const r = await req('POST', `/api/v1/sequences/${sequenceId}/unenroll/${leadId}`, {
        token: ctx.token,
      });
      expect(r.status).toBe(200);
    });
  });

  describe('DELETE /sequences/:id', () => {
    it('deletes a sequence', async () => {
      const s = await req('POST', '/api/v1/sequences', {
        token: ctx.token,
        body: { name: `Del-${uid()}`, steps: [{ id: 'del1', type: 'email', subject: 'Bye' }] },
      });
      const r = await req('DELETE', `/api/v1/sequences/${s.body.id}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });
});
