import { Repository } from './base.ts';
export class AssessmentRepository extends Repository {
  constructor(db: any) { super(db, 'assessment'); }
  bySession(sessionId: string) { return this.one({ sessionId }); }
  // Each attempt is its own session, so attempts are the student's assessments for one experiment.
  async attempts(studentId: string, experimentId: string) {
    return (await this.list({ studentId, experimentId }, { orderBy: { submittedAt: 'asc' } })).map((a, i) => ({ ...a, attempt: i + 1 }));
  }
}
