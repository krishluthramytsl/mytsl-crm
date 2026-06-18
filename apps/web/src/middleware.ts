import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export default withAuth(
  function middleware(request: NextRequest) {
    const host = request.headers.get('host') ?? '';
    const appHost = (process.env['NEXTAUTH_URL'] ?? 'http://localhost:3000')
      .replace(/^https?:\/\//, '')
      .split(':')[0]!;

    // If request comes from a custom domain, inject x-tenant-domain header
    // so server components / API routes can look up the tenant
    if (!host.startsWith('localhost') && !host.startsWith('127.0.0.1') && !host.includes(appHost)) {
      const headers = new Headers(request.headers);
      headers.set('x-tenant-domain', host);
      return NextResponse.next({ request: { headers } });
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  }
);

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/leads/:path*',
    '/pipeline/:path*',
    '/tasks/:path*',
    '/scraper/:path*',
    '/forms/:path*',
    '/outreach/:path*',
    '/automation/:path*',
    '/analytics/:path*',
    '/settings/:path*',
    '/quotes/:path*',
    '/signatures/:path*',
    '/epc/:path*',
    '/properties/:path*',
    '/companies/:path*',
    '/contacts/:path*',
    '/admin/:path*',
    '/attendance/:path*',
  ],
};
