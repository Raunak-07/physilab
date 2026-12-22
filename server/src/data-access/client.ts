import { PrismaClient } from '@prisma/client';
let client: PrismaClient | undefined;
// One client, and so one connection pool, per process. Pool size: ?connection_limit= in DATABASE_URL.
export const prisma = () => client ??= new PrismaClient({ log: ['warn', 'error'] });
export const connect = () => prisma().$connect();
export const disconnect = () => client?.$disconnect();
