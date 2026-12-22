import type { Layers } from '../../integrations/index.ts';
import { fail } from '../../utils/errors.js';
import type { Actor, DataAccess, Notifier } from '../interfaces/index.ts';
import type { Rules } from '../business-rules/index.ts';
import { external, type Sessions } from '../session-manager/index.ts';

export function submissionManager(data: DataAccess, rules: Rules, layers: Layers, notifier: Notifier, sessions: Sessions) {
  return {
    async evaluate(u: Actor, b: any) {
      const s = await rules.owned(u, b.sessionId, 'COMPLETED');
      if (await data.assessment.one({ sessionId: s.id })) fail(409, 'Session already assessed');
      const { results } = await sessions.compute(s);
      const grade = await external(layers.grade({ experimentId: s.experimentId, results, answer: b.answer, graph: b.graph }));
      let saved;
      try {
        saved = await data.transaction(async tx => {
          const a = await tx.assessment.add({ ...grade, sessionId: s.id, studentId: u.id, experimentId: s.experimentId, submittedAt: new Date() });
          await tx.auditLog.add({ event: 'ASSESSMENT_SUBMITTED', userId: u.id });
          return a;
        });
      } catch (err: any) { if (err.code === 'P2002') fail(409, 'Session already assessed'); throw err; }
      await notifier.notify(u.id, 'ASSESSMENT_COMPLETED', `Submission received and assessed: ${saved.marks}/${saved.totalMarks}.`);
      return saved;
    },
    async review(u: Actor, id: string, b: any) {
      const a = await rules.access('assessment', u, id);
      const review = await data.review.add({ assessmentId: id, facultyId: u.id, comment: b.comment, createdAt: new Date() });
      await notifier.notify(a.studentId, 'FACULTY_FEEDBACK', 'Your faculty added feedback to a submission.');
      return review;
    },
    notifications: (u: Actor) => data.notification.list({ userId: u.id })
  };
}
