export const BASE = process.env['TEST_API_URL'] ?? 'http://localhost:4000';

export function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function testEmail() {
  return `test-${uid()}@bd-crm-test.local`;
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiResponse<T = any> {
  status: number;
  body: T;
}

export async function req<T = any>(
  method: Method,
  path: string,
  opts: { body?: any; token?: string } = {}
): Promise<ApiResponse<T>> {
  const url = `${BASE}${path}`;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.token) headers['Authorization'] = `Bearer ${opts.token}`;

  const fetchOpts: RequestInit = { method, headers };
  if (opts.body !== undefined) {
    fetchOpts.body = JSON.stringify(opts.body);
  }

  const res = await fetch(url, fetchOpts);
  let body: any;
  try { body = await res.json(); } catch { body = {}; }
  return { status: res.status, body };
}

async function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

export async function registerAndLogin(): Promise<{
  token: string;
  userId: string;
  tenantId: string;
  email: string;
}> {
  const email = testEmail();
  const password = 'Test1234!';
  const name = `Test-${uid()}`;

  // Retry up to 3 times with 1s delay in case server is restarting
  let reg: ApiResponse<any> | null = null;
  for (let i = 0; i < 3; i++) {
    try {
      reg = await req('POST', '/api/v1/auth/register', {
        body: { email, password, name, companyName: `Corp-${uid()}` },
      });
      break;
    } catch { await sleep(1000); }
  }
  if (!reg || (reg.status !== 201 && reg.status !== 200)) {
    throw new Error(`Register failed ${reg?.status}: ${JSON.stringify(reg?.body)}`);
  }

  let login: ApiResponse<any> | null = null;
  for (let i = 0; i < 3; i++) {
    try {
      login = await req('POST', '/api/v1/auth/login', {
        body: { email, password },
      });
      break;
    } catch { await sleep(1000); }
  }
  if (!login || login.status !== 200) {
    throw new Error(`Login failed ${login?.status}: ${JSON.stringify(login?.body)}`);
  }

  return {
    token: login.body.tokens.accessToken,
    userId: login.body.user.id,
    tenantId: login.body.user.tenantId,
    email,
  };
}

export interface TestCtx {
  token: string;
  userId: string;
  tenantId: string;
  email: string;
}
