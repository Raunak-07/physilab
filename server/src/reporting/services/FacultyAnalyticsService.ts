import { experiments, getSessions, studentCount, type Filters } from "./data";
import { average, histogram, percent } from "./StatisticsService";
import { scores } from "./PerformanceTrackingService";
import { experimentReport } from "./ExperimentAnalyticsService";

export async function facultyAnalytics(f: Filters) {
  const [rows, list, registered] = await Promise.all([getSessions(f), experiments(), studentCount(f.studentIds)]);
  const students = [...new Set(rows.map((r) => r.studentId))].map((id) => {
    const own = rows.filter((r) => r.studentId === id);
    return { id, name: own[0].student, average: average(scores(own)),
      completed: new Set(own.filter((r) => r.status === "COMPLETED").map((r) => r.experimentId)).size };
  }).map((s) => ({ ...s, completionRate: percent(s.completed, list.length) }));
  const ranked = students.filter((s) => s.average !== null).sort((a, b) => a.average! - b.average!);
  return {
    registered, active: students.length, sessions: rows.length,
    completed: rows.filter((r) => r.status === "COMPLETED").length,
    pending: rows.filter((r) => r.pending).length,
    classAverage: average(scores(rows)),
    distribution: histogram(ranked.map((s) => s.average!)),
    lowest: ranked[0] ?? null, highest: ranked.at(-1) ?? null,
    needSupport: ranked.filter((s) => s.average! < 50),
    students, byExperiment: experimentReport(rows, list),
  };
}
