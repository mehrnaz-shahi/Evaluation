import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { config } from 'dotenv';

for (const file of ['.env', '.env.local', '.env.development.local', '.env.production.local']) {
  if (existsSync(file)) config({ path: file, override: file !== '.env' });
}

process.env.DATABASE_URL = process.env.DATABASE_URL
  || process.env.POSTGRES_PRISMA_URL
  || process.env.POSTGRES_URL
  || process.env.POSTGRES_DATABASE_URL
  || '';

process.env.DIRECT_URL = process.env.DIRECT_URL
  || process.env.POSTGRES_URL_NON_POOLING
  || process.env.DATABASE_URL_UNPOOLED
  || process.env.DATABASE_URL;

function run(command) {
  const result = spawnSync(command, {
    stdio: 'inherit',
    shell: true,
    env: process.env,
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run('prisma generate');

const databaseUrl = process.env.DATABASE_URL ?? '';
const shouldMigrate = databaseUrl.length > 0
  && !databaseUrl.includes('localhost')
  && !databaseUrl.includes('127.0.0.1');

if (shouldMigrate) {
  run('prisma migrate deploy');
} else {
  console.log('Skipping prisma migrate deploy because DATABASE_URL is missing or points at localhost.');
}

run('next build');
