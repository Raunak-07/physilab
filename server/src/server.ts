import { prisma, connect, disconnect } from './data-access/client.ts';
import { createApi } from './app.ts';
import { createLayers } from './integrations/index.ts';
import { createMailer } from './utils/mailer.js';
const env = process.env;
if (!env.DATABASE_URL || !env.APP_ORIGIN) throw new Error('DATABASE_URL and APP_ORIGIN are required');
await connect();
const server = createApi({ db: prisma(), mail: createMailer(env), layers: createLayers(env), origin: env.APP_ORIGIN, secure: env.NODE_ENV === 'production', trustProxy: Number(env.TRUST_PROXY ?? 0) })
  .listen(env.PORT ?? 4000);
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => server.close(() => void disconnect()));
