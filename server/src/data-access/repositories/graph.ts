import { Repository } from './base.ts';
export class GraphRepository extends Repository {
  constructor(db: any) { super(db, 'graph'); }
  bySession(sessionId: string) { return this.one({ sessionId }); }
  save(sessionId: string, studentId: string, data: { config: object; points: object[] }) {
    return this.run('upsert', { where: { sessionId }, update: { ...data, updatedAt: new Date() }, create: { sessionId, studentId, ...data, updatedAt: new Date() } });
  }
}
