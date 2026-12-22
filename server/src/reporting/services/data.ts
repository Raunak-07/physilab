import { prisma } from "../../data-access/client.ts";
export interface Filters { studentIds?: string[]; experimentId?: string; from?: Date; to?: Date; status?: "PENDING" | "EVALUATED" }
const db = () => prisma() as any;

export async function experiments(): Promise<{ id: string; experiment_name: string }[]> {
  const list = await db().experiment.findMany({ orderBy: { id: "asc" } });
  return list.map((e: any) => ({ id: e.id, experiment_name: e.content?.name ?? e.content?.title ?? e.id }));
}
export async function getSessions(f: Filters) {
  const sessions = await db().experimentSession.findMany({
    where: { studentId: f.studentIds ? { in: f.studentIds } : undefined, experimentId: f.experimentId, startedAt: { gte: f.from, lte: f.to } },
    orderBy: { startedAt: "asc" },
  });
  const [assessments, users, list] = await Promise.all([
    db().assessment.findMany({ where: { sessionId: { in: sessions.map((s: any) => s.id) } } }),
    db().user.findMany({ where: { id: { in: sessions.map((s: any) => s.studentId) } }, select: { id: true, fullName: true, email: true } }),
    experiments(),
  ]);
  const byAttempt = new Map<string, number>();
  const rows = sessions.map((s: any) => {
    const a = assessments.find((x: any) => x.sessionId === s.id), u = users.find((x: any) => x.id === s.studentId);
    const key = `${s.studentId}:${s.experimentId}`, attempt = (byAttempt.get(key) ?? 0) + 1;
    byAttempt.set(key, attempt);
    return {
      id: s.id as string, studentId: s.studentId as string, student: (u?.fullName ?? "") as string, email: (u?.email ?? "") as string,
      experimentId: s.experimentId as string, experiment: list.find((e) => e.id === s.experimentId)?.experiment_name ?? s.experimentId,
      attempt, status: (s.completedAt ? "COMPLETED" : "IN_PROGRESS") as string, date: s.startedAt as Date,
      duration: s.completedAt ? Math.round((s.completedAt - s.startedAt) / 1000) : null,
      pending: !a, score: a && a.totalMarks ? Math.round((a.marks / a.totalMarks) * 10000) / 100 : null,
      feedback: a ? [a.feedback].flat().join(" ") : null,
      components: (a ? { reading: { score: a.readingAccuracy, max: 100 }, calculation: { score: a.calculationAccuracy, max: 100 } } : {}) as Record<string, { score: number; max: number }>,
    };
  });
  return f.status ? (rows as any[]).filter((r) => r.pending === (f.status === "PENDING")) as Row[] : (rows as Row[]);
}
export type Row = {
  id: string; studentId: string; student: string; email: string; experimentId: string; experiment: string; attempt: number;
  status: string; date: Date; duration: number | null; pending: boolean; score: number | null; feedback: string | null;
  components: Record<string, { score: number; max: number }>;
};
export const studentCount = (ids?: string[]): Promise<number> =>
  db().user.count({ where: { role: { name: { equals: "student", mode: "insensitive" } }, id: ids ? { in: ids } : undefined } });
export async function sessionDetail(ids: string[]) {
  const [readings, calculations] = await Promise.all([
    db().reading.findMany({ where: { sessionId: { in: ids } }, orderBy: { number: "asc" } }),
    db().calculation.findMany({ where: { sessionId: { in: ids }, stale: false } }),
  ]);
  return ids.map((id) => ({ id,
    readings: readings.filter((r: any) => r.sessionId === id),
    calculations: calculations.filter((c: any) => c.sessionId === id) }));
}
export const assignedStudents = async (facultyId: string): Promise<string[]> =>
  (await db().facultyStudent.findMany({ where: { facultyId } })).map((x: any) => x.studentId);
