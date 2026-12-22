import { Repository } from './base.ts';
export class ReadingRepository extends Repository {
  constructor(db: any) { super(db, 'reading'); }
  bySession(sessionId: string) { return this.list({ sessionId }, { orderBy: { number: 'asc' } }); }
  async nextNumber(sessionId: string) { return Math.max(0, ...(await this.list({ sessionId })).map(r => r.number)) + 1; }
}
export class RevisionRepository extends Repository {
  constructor(db: any) { super(db, 'readingRevision'); }
}
