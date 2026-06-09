import { req, registerAndLogin, TestCtx } from '../helpers';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

let ctx: TestCtx;

beforeAll(async () => { ctx = await registerAndLogin(); });

describe('IMPORT', () => {
  describe('GET /import — history', () => {
    it('lists import history', async () => {
      const r = await req('GET', '/api/v1/import', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('returns 401 without token', async () => {
      const r = await req('GET', '/api/v1/import');
      expect(r.status).toBe(401);
    });
  });

  describe('POST /import — upload CSV', () => {
    it('uploads a CSV file', async () => {
      const csvContent = 'firstName,lastName,email,company\nJane,Smith,jane@test.com,SmithCo\nBob,Jones,bob@test.com,JonesCo';
      const tmpFile = path.join(os.tmpdir(), `test-import-${Date.now()}.csv`);
      fs.writeFileSync(tmpFile, csvContent);

      const boundary = '----FormBoundary' + Date.now();
      const fileContent = fs.readFileSync(tmpFile);
      const body = Buffer.concat([
        Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="test.csv"\r\nContent-Type: text/csv\r\n\r\n`),
        fileContent,
        Buffer.from(`\r\n--${boundary}--\r\n`),
      ]);

      const port = process.env['TEST_PORT'] ?? 4000;
      const res = await fetch(`http://localhost:${port}/api/v1/import`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ctx.token}`,
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
        },
        body,
      });

      fs.unlinkSync(tmpFile);
      expect([200, 201, 202]).toContain(res.status);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/import', { body: {} });
      expect(r.status).toBe(401);
    });
  });
});
