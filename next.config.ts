import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: [
    '@neondatabase/serverless',
    '@prisma/adapter-neon',
    '@prisma/client',
    'ws',
  ],
  outputFileTracingIncludes: {
    '/api/**': ['./node_modules/.prisma/client/**'],
  },
  experimental: {
    proxyClientMaxBodySize: '25mb',
  },
};

export default nextConfig;
