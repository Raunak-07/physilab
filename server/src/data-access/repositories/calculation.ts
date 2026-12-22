import { Repository } from './base.ts';
// Rows are never overwritten: each recalculation adds one, which keeps the history.
export class CalculationRepository extends Repository {
  constructor(db: any) { super(db, 'calculation'); }
  history(sessionId: string) { return this.list({ sessionId }, { orderBy: { createdAt: 'desc' } }); }
  current(sessionId: string) { return this.one({ sessionId, stale: false }); }
  invalidate(sessionId: string) { return this.change({ sessionId }, { stale: true }); }
}
