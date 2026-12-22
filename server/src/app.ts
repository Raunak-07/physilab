import { createApp } from './core.js';
import { extend } from './routes/index.ts';
import type { Layers } from './integrations/index.ts';
export const createApi = (o: { db: any; mail: any; origin: string; layers: Layers; secure?: boolean; trustProxy?: number }) =>
  createApp({ ...o, extend: extend(o.layers, o.mail) });
