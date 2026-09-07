import { existsSync } from 'node:fs';
import { config } from 'dotenv';

function withQueryParam(url: string, key: string, value: string) {
  if (url.includes(`${key}=`)) return url;
  return `${url}${url.includes('?') ? '&' : '?'}${key}=${value}`;
}

function prepareDatabaseUrl(url: string) {
  let next = url;
  if (next.includes('neon.tech')) next = withQueryParam(next, 'sslmode', 'require');
  if (next.includes('-pooler')) next = withQueryParam(next, 'pgbouncer', 'true');
  return next;
}

export function loadDatabaseEnv() {
  for (const file of ['.env', '.env.local', '.env.development.local', '.env.production.local']) {
    if (existsSync(file)) config({ path: file, override: file !== '.env' });
  }

  const pooled = process.env.DATABASE_URL
    || process.env.POSTGRES_PRISMA_URL
    || process.env.POSTGRES_URL
    || process.env.POSTGRES_DATABASE_URL;

  const direct = process.env.DIRECT_URL
    || process.env.POSTGRES_URL_NON_POOLING
    || process.env.DATABASE_URL_UNPOOLED
    || process.env.POSTGRES_URL
    || pooled;

  if (pooled) process.env.DATABASE_URL = prepareDatabaseUrl(pooled);
  if (direct) process.env.DIRECT_URL = prepareDatabaseUrl(direct);
}
