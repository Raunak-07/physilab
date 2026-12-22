import { PrismaClient } from '@prisma/client';
import { seed } from '../src/services/seed.js';
const db = new PrismaClient();
await seed(db, process.env);
await db.$disconnect();
