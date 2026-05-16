import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@bd-crm/shared', '@bd-crm/ui'],
  experimental: {
    typedRoutes: true,
  },
};

export default nextConfig;
