import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@bd-crm/shared', '@bd-crm/ui'],
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    typedRoutes: false,
  },
};

export default nextConfig;
