import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: {
    '/api/**': ['./node_modules/.prisma/client/**'],
  },
  experimental: {
    proxyClientMaxBodySize: '25mb',
  },
};

export default nextConfig;
