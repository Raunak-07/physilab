import { HttpError } from '../utils/errors.js';
export class DataError extends HttpError {
  code: string;
  constructor(status: number, message: string, code: string) { super(status, message); this.code = code; }
}
const KNOWN: Record<string, [number, string]> = { P2002: [409, 'Record already exists'], P2003: [409, 'Related record is missing or in use'], P2025: [404, 'Record not found'], P2034: [409, 'The data changed. Try again.'] };
export async function guard<T>(query: () => Promise<T>): Promise<T> {
  try { return await query(); } catch (e: any) {
    if (e instanceof HttpError) throw e;
    const known = KNOWN[e.code];
    if (known) throw new DataError(known[0], known[1], e.code);
    console.error('database error', e.code ?? e.name);
    throw new DataError(503, 'The database is unavailable. Try again later.', 'DB');
  }
}
