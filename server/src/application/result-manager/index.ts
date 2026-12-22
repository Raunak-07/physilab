import { EXPERIMENTS } from '../../config/experiments.ts';
import type { Actor, DataAccess } from '../interfaces/index.ts';
import type { Rules } from '../business-rules/index.ts';
const average = (a: any[], k: string) => a.length ? Math.round(a.reduce((s, x) => s + x[k], 0) / a.length * 10) / 10 : 0;
export const summarize = (list: any[]) => ({ count: list.length, averageAccuracy: average(list, 'accuracy'), averageReadingAccuracy: average(list, 'readingAccuracy'), averageCalculationAccuracy: average(list, 'calculationAccuracy') });

export function resultManager(data: DataAccess, rules: Rules) {
  const result = async (a: any) => {
    const s = await data.user.one({ id: a.studentId });
    return { ...a, student: { id: s.id, fullName: s.fullName, memberId: s.memberId }, experimentName: EXPERIMENTS[a.experimentId].name, completionStatus: 'COMPLETED', reviews: await data.review.list({ assessmentId: a.id }) };
  };
  const results = async (u: Actor, extra = {}) => Promise.all((await data.assessment.list({ ...await rules.visible(u), ...extra })).sort((a, b) => b.submittedAt - a.submittedAt).map(result));
  return {
    results,
    result: async (u: Actor, id: string) => result(await rules.access('assessment', u, id)),
    summary: async (u: Actor) => summarize(await results(u))
  };
}
export type Results = ReturnType<typeof resultManager>;
