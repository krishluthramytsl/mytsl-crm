import { req, registerAndLogin, uid, TestCtx } from '../helpers';

let ctx: TestCtx;
let epcRecordId: string;

beforeAll(async () => { ctx = await registerAndLogin(); });

describe('EPC', () => {
  describe('POST /epc/search', () => {
    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/epc/search', {
        body: { postcode: 'SW1A 1AA' },
      });
      expect(r.status).toBe(401);
    });

    it('searches with postcode (mock provider)', async () => {
      const r = await req('POST', '/api/v1/epc/search', {
        token: ctx.token,
        body: { postcode: 'SW1A 1AA', size: 5 },
      });
      expect([200, 503]).toContain(r.status);
    });
  });

  describe('POST /epc/records/manual — create manual record', () => {
    it('creates a manual EPC record', async () => {
      const r = await req('POST', '/api/v1/epc/records/manual', {
        token: ctx.token,
        body: {
          address: `${uid()} Test Street`,
          postcode: 'SW1A 1AA',
          currentEnergyRating: 'C',
          potentialEnergyRating: 'B',
          propertyType: 'House',
        },
      });
      expect(r.status).toBe(201);
      if (r.body.id) epcRecordId = r.body.id;
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/epc/records/manual', {
        body: { address: 'Test', postcode: 'SW1A 1AA' },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('GET /epc/records', () => {
    it('lists EPC records', async () => {
      const r = await req('GET', '/api/v1/epc/records', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('returns 401 without token', async () => {
      const r = await req('GET', '/api/v1/epc/records');
      expect(r.status).toBe(401);
    });
  });

  describe('GET /epc/stats', () => {
    it('returns EPC statistics', async () => {
      const r = await req('GET', '/api/v1/epc/stats', { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });

  describe('PATCH /epc/records/:id — update', () => {
    it('updates an EPC record if one exists', async () => {
      if (!epcRecordId) return;
      const r = await req('PATCH', `/api/v1/epc/records/${epcRecordId}`, {
        token: ctx.token,
        body: {
          address: 'Updated Street',
          postcode: 'SW1A 1AA',
          currentEnergyRating: 'B',
        },
      });
      expect(r.status).toBe(200);
    });
  });

  describe('DELETE /epc/records/:id', () => {
    it('deletes an EPC record if one exists', async () => {
      if (!epcRecordId) return;
      const r = await req('DELETE', `/api/v1/epc/records/${epcRecordId}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });
});
