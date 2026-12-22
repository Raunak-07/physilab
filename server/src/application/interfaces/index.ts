export type { DataAccess } from '../../data-access/index.ts';
import type { DataAccess } from '../../data-access/index.ts';
export interface Notifier { notify(userId: string, type: string, message: string): Promise<void>; }
export type Actor = { id: string; role: string; permissions: string[] };
