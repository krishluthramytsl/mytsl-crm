import { req, registerAndLogin, uid, TestCtx } from '../helpers';

let ctx: TestCtx;
let tagName: string;

beforeAll(async () => { ctx = await registerAndLogin(); });

describe('TAGS', () => {
  describe('POST /tags — create', () => {
    it('creates a tag with name and color', async () => {
      tagName = `tag-${uid()}`;
      const r = await req('POST', '/api/v1/tags', {
        token: ctx.token,
        body: { name: tagName, color: '#ff5733' },
      });
      expect(r.status).toBe(201);
      expect(r.body.name).toBe(tagName);
    });

    it('creates a tag with only name', async () => {
      const r = await req('POST', '/api/v1/tags', {
        token: ctx.token,
        body: { name: `min-${uid()}` },
      });
      expect(r.status).toBe(201);
    });

    it('rejects missing name', async () => {
      const r = await req('POST', '/api/v1/tags', {
        token: ctx.token,
        body: { color: '#000000' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/tags', {
        body: { name: 'unauth-tag' },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('GET /tags — list', () => {
    it('lists all tags', async () => {
      const r = await req('GET', '/api/v1/tags', { token: ctx.token });
      expect(r.status).toBe(200);
      expect(Array.isArray(r.body)).toBe(true);
    });

    it('returns 401 without token', async () => {
      const r = await req('GET', '/api/v1/tags');
      expect(r.status).toBe(401);
    });
  });

  describe('DELETE /tags/:name', () => {
    it('deletes a tag by name', async () => {
      const name = `del-${uid()}`;
      await req('POST', '/api/v1/tags', {
        token: ctx.token,
        body: { name },
      });
      const r = await req('DELETE', `/api/v1/tags/${name}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });
});
