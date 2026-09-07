import { PrismaClient } from '@prisma/client';
import { loadDatabaseEnv } from './load-db-env';

loadDatabaseEnv();

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

globalForPrisma.prisma = prisma;
