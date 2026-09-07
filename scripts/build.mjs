import { spawnSync } from 'node:child_process';
import { config } from 'dotenv';

config();

if (!process.env.DIRECT_URL) {
  process.env.DIRECT_URL = process.env.DATABASE_URL;
}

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
