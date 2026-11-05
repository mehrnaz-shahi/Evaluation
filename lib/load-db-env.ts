import { existsSync } from 'node:fs';
import { config } from 'dotenv';

function withQueryParam(url: string, key: string, value: string) {
  if (url.includes(`${key}=`)) return url;
  return `${url}${url.includes('?') ? '&' : '?'}${key}=${value}`;
}

function isNeonUrl(url: string) {
  return url.includes('neon.tech') || url.includes('neon.build');
}

function prepareDatabaseUrl(url: string) {
  let next = url.trim();
  if (!isNeonUrl(next)) return next;
  next = withQueryParam(next, 'sslmode', 'require');
  next = withQueryParam(next, 'connect_timeout', '15');
  return next;
}

function firstDefined(values: Array<string | undefined>) {
  for (const value of values) {
    const trimmed = value?.trim();
    if (trimmed) return trimmed;
  }
}

export function loadDatabaseEnv() {
  // Match Next.js env loading: never apply .env.production.local in development
  // (it was overriding STAGE2_DEV_PREVIEW and other local flags).
  const isProd = process.env.NODE_ENV === 'production';
  const files = [
    '.env',
    '.env.local',
    isProd ? '.env.production.local' : '.env.development.local',
  ];
  for (const file of files) {
    if (existsSync(file)) config({ path: file, override: file !== '.env' });
  }

  const pooledCandidates = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.POSTGRES_URL,
    process.env.POSTGRES_DATABASE_URL,
  ];
  const pooled = pooledCandidates.find((value) => value?.includes('-pooler'))
    || firstDefined(pooledCandidates);

  const direct = firstDefined([
    process.env.DIRECT_URL,
    process.env.POSTGRES_URL_NON_POOLING,
    process.env.DATABASE_URL_UNPOOLED,
    pooledCandidates.find((value) => value && !value.includes('-pooler')),
    pooled,
  ]);

  if (pooled) process.env.DATABASE_URL = prepareDatabaseUrl(pooled);
  if (direct) process.env.DIRECT_URL = prepareDatabaseUrl(direct);
}
