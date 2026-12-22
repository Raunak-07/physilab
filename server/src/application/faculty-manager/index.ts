import { EXPERIMENTS } from '../../config/experiments.ts';
import { fail } from '../../utils/errors.js';
import type { Actor, DataAccess } from '../interfaces/index.ts';
import type { Rules } from '../business-rules/index.ts';
import { summarize, type Results } from '../result-manager/index.ts';

export function facultyManager(data: DataAccess, rules: Rules, results: Results, repo: any) {
  const students = async (u: Actor) => {
    const ids = await rules.scope(u), role = await repo.roleByName('STUDENT');
    return Promise.all((await data.user.list({ roleId: role.id, ...(ids && { id: { in: ids } }) })).map(repo.publicUser)) as Promise<any[]>;
  };
  const experimentStats = async (u: Actor) => {
    const where = await rules.visible(u);
    const [scores, completion] = await Promise.all([data.performance.byExperiment(where), data.performance.completion(where)]);
    return Object.keys(EXPERIMENTS).map(id => ({ id, name: EXPERIMENTS[id].name, ...completion(id), ...(scores[id] ?? summarize([])) }));
  };
  return {
    students, experimentStats,
    async student(u: Actor, id: string) {
      const s = (await students(u)).find(x => x.id === id) ?? fail(404, 'Student not found');
      const list = await results.results(u, { studentId: id });
      return { ...s, progress: { experimentsAssessed: new Set(list.map(a => a.experimentId)).size, of: 5 }, ...summarize(list), weak: list.filter(a => a.accuracy < 60).map(a => a.experimentName) };
    },
    async analytics(u: Actor) {
      const perStudent = await data.performance.byStudent(await rules.visible(u));
      const all = await students(u), list = await results.results(u), experiments = await experimentStats(u);
      return { totalStudents: all.length, completedExperiments: experiments.reduce((n, e) => n + e.completed, 0), ...summarize(list), experiments,
        weakStudents: all.map(s => ({ id: s.id, fullName: s.fullName, ...(perStudent[s.id] ?? summarize([])) })).filter(s => s.count && s.averageAccuracy < 60),
        recentSubmissions: list.slice(0, 10), chart: experiments.map(e => ({ n: e.name, s: e.averageAccuracy })) };
    }
  };
}
