import { req, registerAndLogin, uid, TestCtx } from '../helpers';

let ctx: TestCtx;
let productId: string;

beforeAll(async () => { ctx = await registerAndLogin(); });

describe('PRODUCTS', () => {
  describe('POST /products — create', () => {
    it('creates product with all fields', async () => {
      const r = await req('POST', '/api/v1/products', {
        token: ctx.token,
        body: {
          name: `Product-${uid()}`,
          description: 'A great product',
          price: 9999,
          unit: 'per month',
          currency: 'INR',
          category: 'SaaS',
        },
      });
      expect(r.status).toBe(201);
      expect(r.body.id).toBeDefined();
      productId = r.body.id;
    });

    it('creates product with minimum fields', async () => {
      const r = await req('POST', '/api/v1/products', {
        token: ctx.token,
        body: { name: `MinProd-${uid()}`, price: 100 },
      });
      expect(r.status).toBe(201);
    });

    it('rejects missing name', async () => {
      const r = await req('POST', '/api/v1/products', {
        token: ctx.token,
        body: { price: 100 },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/products', {
        body: { name: 'Unauth', price: 100 },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('GET /products — list', () => {
    it('lists all products', async () => {
      const r = await req('GET', '/api/v1/products', { token: ctx.token });
      expect(r.status).toBe(200);
      expect(Array.isArray(r.body)).toBe(true);
    });

    it('filters active products', async () => {
      const r = await req('GET', '/api/v1/products?active=true', { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });

  describe('PUT /products/:id — update', () => {
    it('updates product price', async () => {
      const r = await req('PUT', `/api/v1/products/${productId}`, {
        token: ctx.token,
        body: { price: 14999, description: 'Updated description' },
      });
      expect(r.status).toBe(200);
      expect(Number(r.body.price)).toBe(14999);
    });
  });

  describe('DELETE /products/:id', () => {
    it('deletes a product', async () => {
      const p = await req('POST', '/api/v1/products', {
        token: ctx.token,
        body: { name: `Del-${uid()}`, price: 1 },
      });
      const r = await req('DELETE', `/api/v1/products/${p.body.id}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });
  });
});
