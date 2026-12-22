import { Repository } from './base.ts';
export class SessionRepository extends Repository {
  constructor(db: any) { super(db, 'experimentSession'); }
  byStudent(studentId: string, experimentId?: string, page = 1) {
    return this.list({ studentId, ...(experimentId && { experimentId }) }, { page, size: 50, orderBy: { startedAt: 'desc' } });
  }
  setStatus(id: string, from: string, status: string) { return this.change({ id, status: from }, { status, lastActivityAt: new Date(), ...(status === 'COMPLETED' && { completedAt: new Date() }) }); }
}
