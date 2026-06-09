import { req, registerAndLogin, uid, TestCtx } from '../helpers';

let ctx: TestCtx;
let leadId: string;

beforeAll(async () => {
  ctx = await registerAndLogin();
  const lead = await req('POST', '/api/v1/leads', {
    token: ctx.token,
    body: {
      firstName: 'AILead',
      lastName: 'Test',
      email: `ai-${uid()}@test.com`,
      company: 'AI Corp',
      industry: 'Technology',
    },
  });
  leadId = lead.body.id;
});

describe('AI', () => {
  describe('GET /ai/icp', () => {
    it('gets ICP configuration', async () => {
      const r = await req('GET', '/api/v1/ai/icp', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('returns 401 without token', async () => {
      const r = await req('GET', '/api/v1/ai/icp');
      expect(r.status).toBe(401);
    });
  });

  describe('PUT /ai/icp', () => {
    it('updates ICP configuration', async () => {
      const r = await req('PUT', '/api/v1/ai/icp', {
        token: ctx.token,
        body: {
          industries: ['Technology', 'Finance'],
          companySizes: ['50-200', '200-1000'],
          jobTitles: ['CEO', 'CTO', 'VP Engineering'],
          locations: ['Mumbai', 'Bangalore'],
        },
      });
      expect(r.status).toBe(200);
    });
  });

  describe('POST /ai/query', () => {
    it('rejects missing query', async () => {
      const r = await req('POST', '/api/v1/ai/query', {
        token: ctx.token,
        body: {},
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/ai/query', {
        body: { query: 'show me all leads' },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('POST /ai/leads/check-duplicate', () => {
    it('checks for duplicate leads by email (requires firstName+lastName)', async () => {
      const r = await req('POST', '/api/v1/ai/leads/check-duplicate', {
        token: ctx.token,
        body: { firstName: 'Test', lastName: 'Dup', email: `ai-${uid()}@test.com` },
      });
      expect(r.status).toBe(200);
    });
  });

  describe('POST /ai/leads/:id/enrich', () => {
    it('triggers lead enrichment (graceful without Gemini key)', async () => {
      const r = await req('POST', `/api/v1/ai/leads/${leadId}/enrich`, {
        token: ctx.token,
      });
      expect([200, 202, 503]).toContain(r.status);
    });

    it('returns 4xx for unknown lead', async () => {
      const r = await req('POST', '/api/v1/ai/leads/unknown-lead/enrich', {
        token: ctx.token,
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('POST /ai/leads/enrich/batch', () => {
    it('rejects empty leadIds', async () => {
      const r = await req('POST', '/api/v1/ai/leads/enrich/batch', {
        token: ctx.token,
        body: { leadIds: [] },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('accepts valid leadIds', async () => {
      const r = await req('POST', '/api/v1/ai/leads/enrich/batch', {
        token: ctx.token,
        body: { leadIds: [leadId] },
      });
      expect([200, 202, 503]).toContain(r.status);
    });
  });

  describe('POST /ai/write-email', () => {
    it('rejects missing leadId', async () => {
      const r = await req('POST', '/api/v1/ai/write-email', {
        token: ctx.token,
        body: { tone: 'professional', goal: 'intro' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/ai/write-email', {
        body: { leadId, tone: 'professional', goal: 'intro' },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('POST /ai/translate', () => {
    it('rejects missing text', async () => {
      const r = await req('POST', '/api/v1/ai/translate', {
        token: ctx.token,
        body: { targetLanguage: 'Hindi' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });
  });
});
