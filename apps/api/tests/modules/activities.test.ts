import { req, registerAndLogin, uid, TestCtx } from '../helpers';

let ctx: TestCtx;
let leadId: string;
let activityId: string;

beforeAll(async () => {
  ctx = await registerAndLogin();
  const lead = await req('POST', '/api/v1/leads', {
    token: ctx.token,
    body: { firstName: 'Activity', lastName: 'Lead', email: `actlead-${uid()}@test.com` },
  });
  leadId = lead.body.id;
});

describe('ACTIVITIES', () => {
  describe('POST /activities — create', () => {
    it('creates call activity with all fields', async () => {
      const r = await req('POST', '/api/v1/activities', {
        token: ctx.token,
        body: {
          leadId,
          type: 'call_made',
          subject: 'Discovery Call',
          body: 'Discussed pain points',
          outcome: 'Follow up scheduled',
          duration: 30,
        },
      });
      expect(r.status).toBe(201);
      expect(r.body.id).toBeDefined();
      activityId = r.body.id;
    });

    it('creates email activity', async () => {
      const r = await req('POST', '/api/v1/activities', {
        token: ctx.token,
        body: { leadId, type: 'email_sent', subject: 'Intro email' },
      });
      expect(r.status).toBe(201);
    });

    it('creates meeting activity', async () => {
      const r = await req('POST', '/api/v1/activities', {
        token: ctx.token,
        body: { leadId, type: 'meeting', subject: 'Product Demo' },
      });
      expect(r.status).toBe(201);
    });

    it('creates note activity', async () => {
      const r = await req('POST', '/api/v1/activities', {
        token: ctx.token,
        body: { leadId, type: 'note', subject: 'Internal note' },
      });
      expect(r.status).toBe(201);
    });

    it('rejects missing leadId', async () => {
      const r = await req('POST', '/api/v1/activities', {
        token: ctx.token,
        body: { type: 'call', subject: 'No Lead' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('rejects missing type', async () => {
      const r = await req('POST', '/api/v1/activities', {
        token: ctx.token,
        body: { leadId, subject: 'No Type' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('rejects invalid type', async () => {
      const r = await req('POST', '/api/v1/activities', {
        token: ctx.token,
        body: { leadId, type: 'smoke_signal', subject: 'Bad Type' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/activities', {
        body: { leadId, type: 'call', subject: 'Unauthorized' },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('GET /activities/recent', () => {
    it('returns recent activities', async () => {
      const r = await req('GET', '/api/v1/activities/recent', { token: ctx.token });
      expect(r.status).toBe(200);
      expect(Array.isArray(r.body)).toBe(true);
    });
  });

  describe('GET /activities/lead/:leadId', () => {
    it('lists activities for a lead', async () => {
      const r = await req('GET', `/api/v1/activities/lead/${leadId}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('filters by type', async () => {
      const r = await req('GET', `/api/v1/activities/lead/${leadId}?type=call_made`, { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('paginates', async () => {
      const r = await req('GET', `/api/v1/activities/lead/${leadId}?page=1&limit=5`, { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });

  describe('DELETE /activities/:id', () => {
    it('deletes an activity', async () => {
      const r = await req('DELETE', `/api/v1/activities/${activityId}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('returns 404 for unknown ID', async () => {
      const r = await req('DELETE', '/api/v1/activities/unknown-id', { token: ctx.token });
      expect(r.status).toBe(404);
    });
  });
});
