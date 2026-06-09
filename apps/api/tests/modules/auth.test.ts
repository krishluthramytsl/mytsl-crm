import { req, registerAndLogin, uid, testEmail, TestCtx } from '../helpers';

let ctx: TestCtx;

beforeAll(async () => { ctx = await registerAndLogin(); });

describe('AUTH', () => {
  describe('POST /auth/register', () => {
    it('registers a new tenant successfully', async () => {
      const r = await req('POST', '/api/v1/auth/register', {
        body: { email: testEmail(), password: 'Test1234!', name: 'New User', companyName: 'New Corp' },
      });
      expect([200, 201]).toContain(r.status);
      expect(r.body.success).toBe(true);
      expect(r.body.data.user.email).toBeDefined();
      expect(r.body.data.tenant.name).toBe('New Corp');
    });

    it('rejects duplicate email', async () => {
      const email = testEmail();
      await req('POST', '/api/v1/auth/register', {
        body: { email, password: 'Test1234!', name: 'A', companyName: 'B' },
      });
      const r2 = await req('POST', '/api/v1/auth/register', {
        body: { email, password: 'Test1234!', name: 'A', companyName: 'B' },
      });
      expect(r2.status).toBeGreaterThanOrEqual(400);
    });

    it('rejects missing email', async () => {
      const r = await req('POST', '/api/v1/auth/register', {
        body: { password: 'Test1234!', name: 'A', companyName: 'B' },
      });
      expect(r.status).toBe(422);
    });

    it('rejects missing password', async () => {
      const r = await req('POST', '/api/v1/auth/register', {
        body: { email: testEmail(), name: 'A', companyName: 'B' },
      });
      expect(r.status).toBe(422);
    });

    it('rejects missing name', async () => {
      const r = await req('POST', '/api/v1/auth/register', {
        body: { email: testEmail(), password: 'Test1234!', companyName: 'B' },
      });
      expect(r.status).toBe(422);
    });

    it('rejects missing companyName', async () => {
      const r = await req('POST', '/api/v1/auth/register', {
        body: { email: testEmail(), password: 'Test1234!', name: 'A' },
      });
      expect(r.status).toBe(422);
    });

    it('rejects weak password (no uppercase)', async () => {
      const r = await req('POST', '/api/v1/auth/register', {
        body: { email: testEmail(), password: 'test1234!', name: 'A', companyName: 'B' },
      });
      expect(r.status).toBe(422);
    });

    it('rejects weak password (no number)', async () => {
      const r = await req('POST', '/api/v1/auth/register', {
        body: { email: testEmail(), password: 'TestAbcd!', name: 'A', companyName: 'B' },
      });
      expect(r.status).toBe(422);
    });

    it('rejects invalid email format', async () => {
      const r = await req('POST', '/api/v1/auth/register', {
        body: { email: 'notanemail', password: 'Test1234!', name: 'A', companyName: 'B' },
      });
      expect(r.status).toBe(422);
    });
  });

  describe('POST /auth/login', () => {
    it('logs in with valid credentials', async () => {
      const r = await req('POST', '/api/v1/auth/login', {
        body: { email: ctx.email, password: 'Test1234!' },
      });
      expect(r.status).toBe(200);
      expect(r.body.tokens.accessToken).toBeDefined();
      expect(r.body.tokens.refreshToken).toBeDefined();
      expect(r.body.user.email).toBe(ctx.email);
    });

    it('rejects wrong password', async () => {
      const r = await req('POST', '/api/v1/auth/login', {
        body: { email: ctx.email, password: 'WrongPass1!' },
      });
      expect(r.status).toBe(401);
    });

    it('rejects non-existent email', async () => {
      const r = await req('POST', '/api/v1/auth/login', {
        body: { email: 'nobody@nowhere.com', password: 'Test1234!' },
      });
      expect(r.status).toBe(401);
    });

    it('rejects missing email', async () => {
      const r = await req('POST', '/api/v1/auth/login', {
        body: { password: 'Test1234!' },
      });
      expect(r.status).toBe(422);
    });

    it('rejects missing password', async () => {
      const r = await req('POST', '/api/v1/auth/login', {
        body: { email: ctx.email },
      });
      expect(r.status).toBe(422);
    });
  });

  describe('GET /auth/me', () => {
    it('returns current user with valid token', async () => {
      const r = await req('GET', '/api/v1/auth/me', { token: ctx.token });
      expect(r.status).toBe(200);
      expect(r.body.email).toBe(ctx.email);
    });

    it('returns 401 without token', async () => {
      const r = await req('GET', '/api/v1/auth/me');
      expect(r.status).toBe(401);
    });

    it('returns 401 with invalid token', async () => {
      const r = await req('GET', '/api/v1/auth/me', { token: 'bad.token.here' });
      expect(r.status).toBe(401);
    });
  });

  describe('PUT /auth/profile', () => {
    it('updates name successfully', async () => {
      const r = await req('PUT', '/api/v1/auth/profile', {
        token: ctx.token,
        body: { name: 'Updated Name' },
      });
      expect(r.status).toBe(200);
      expect(r.body.name).toBe('Updated Name');
    });

    it('returns 401 without token', async () => {
      const r = await req('PUT', '/api/v1/auth/profile', { body: { name: 'X' } });
      expect(r.status).toBe(401);
    });
  });

  describe('PUT /auth/password', () => {
    it('rejects wrong current password', async () => {
      const r = await req('PUT', '/api/v1/auth/password', {
        token: ctx.token,
        body: { currentPassword: 'WrongPass1!', newPassword: 'New1234!' },
      });
      expect(r.status).toBe(400);
    });

    it('changes password with correct current password', async () => {
      const email = testEmail();
      const pw = 'Test1234!';
      await req('POST', '/api/v1/auth/register', {
        body: { email, password: pw, name: 'PwUser', companyName: 'PwCorp' },
      });
      const login = await req('POST', '/api/v1/auth/login', { body: { email, password: pw } });
      const t = login.body.tokens.accessToken;

      const r = await req('PUT', '/api/v1/auth/password', {
        token: t,
        body: { currentPassword: pw, newPassword: 'New1234!' },
      });
      expect(r.status).toBe(200);
    });
  });

  describe('POST /auth/refresh', () => {
    it('refreshes token with valid refresh token', async () => {
      const login = await req('POST', '/api/v1/auth/login', {
        body: { email: ctx.email, password: 'Test1234!' },
      });
      const refreshToken = login.body.tokens.refreshToken;
      const r = await req('POST', '/api/v1/auth/refresh', {
        body: { refreshToken },
      });
      expect(r.status).toBe(200);
      expect(r.body.accessToken).toBeDefined();
    });

    it('rejects invalid refresh token', async () => {
      const r = await req('POST', '/api/v1/auth/refresh', {
        body: { refreshToken: 'invalid.token' },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('GET /auth/users (admin)', () => {
    it('lists team members as admin', async () => {
      const r = await req('GET', '/api/v1/auth/users', { token: ctx.token });
      expect(r.status).toBe(200);
      expect(Array.isArray(r.body)).toBe(true);
    });

    it('returns 401 without token', async () => {
      const r = await req('GET', '/api/v1/auth/users');
      expect(r.status).toBe(401);
    });
  });

  describe('GET /auth/tenant', () => {
    it('returns tenant info', async () => {
      const r = await req('GET', '/api/v1/auth/tenant', { token: ctx.token });
      expect(r.status).toBe(200);
      expect(r.body.id).toBe(ctx.tenantId);
    });
  });
});
