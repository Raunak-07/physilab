import { Repository } from './base.ts';
const round = (v: number | null | undefined) => Math.round((v ?? 0) * 10) / 10;
const AVG = { accuracy: true, readingAccuracy: true, calculationAccuracy: true };
const shape = (g: any) => ({ count: g?._count._all ?? 0, averageAccuracy: round(g?._avg.accuracy), averageReadingAccuracy: round(g?._avg.readingAccuracy), averageCalculationAccuracy: round(g?._avg.calculationAccuracy) });
export class PerformanceRepository extends Repository {
  constructor(db: any) { super(db, 'assessment'); }
  private group(by: string, where: object) { return this.run<any[]>('groupBy', { by: [by], where, _count: { _all: true }, _avg: AVG }); }
  async byExperiment(where: object) { return Object.fromEntries((await this.group('experimentId', where)).map(g => [g.experimentId, shape(g)])); }
  async byStudent(where: object) { return Object.fromEntries((await this.group('studentId', where)).map(g => [g.studentId, shape(g)])); }
  async completion(where: object) {
    const rows: any[] = await (this.db.experimentSession.groupBy({ by: ['experimentId', 'status'], where: { ...where, status: { not: 'RESET' } }, _count: { _all: true } }));
    return (id: string) => {
      const own = rows.filter(r => r.experimentId === id), started = own.reduce((n, r) => n + r._count._all, 0), completed = own.find(r => r.status === 'COMPLETED')?._count._all ?? 0;
      return { started, completed, completionPercent: started ? Math.round(100 * completed / started) : 0 };
    };
  }
  scoreHistory(studentId: string) { return this.list({ studentId }, { orderBy: { submittedAt: 'asc' } }); }
}
