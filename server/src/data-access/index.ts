import { guard } from './errors.ts';
import { Repository } from './repositories/base.ts';
import { UserRepository } from './repositories/user.ts';
import { ExperimentRepository } from './repositories/experiment.ts';
import { SessionRepository } from './repositories/session.ts';
import { ReadingRepository, RevisionRepository } from './repositories/reading.ts';
import { CalculationRepository } from './repositories/calculation.ts';
import { AssessmentRepository } from './repositories/assessment.ts';
import { GraphRepository } from './repositories/graph.ts';
import { PerformanceRepository } from './repositories/performance.ts';
import { ActivityRepository, NotificationRepository, RoleRepository } from './repositories/records.ts';

export function createDataAccess(db: any) {
  const table = (name: string) => new Repository(db, name);
  return {
    user: new UserRepository(db), role: new RoleRepository(db), permission: table('permission'), experiment: new ExperimentRepository(db),
    experimentSession: new SessionRepository(db), reading: new ReadingRepository(db), readingRevision: new RevisionRepository(db),
    calculation: new CalculationRepository(db), assessment: new AssessmentRepository(db), graph: new GraphRepository(db),
    performance: new PerformanceRepository(db), notification: new NotificationRepository(db), auditLog: new ActivityRepository(db),
    review: table('review'), experimentSetting: table('experimentSetting'), institution: table('institution'), setting: table('setting'), facultyStudent: table('facultyStudent'),
    transaction: <T>(fn: (tx: any) => Promise<T>): Promise<T> => guard<T>(() => db.$transaction((tx: any) => fn(createDataAccess(tx)))),
    healthy: () => guard(() => db.role.findFirst({})).then(() => true, () => false)
  };
}
export type DataAccess = ReturnType<typeof createDataAccess>;
