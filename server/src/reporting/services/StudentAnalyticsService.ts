import { experiments, getSessions, type Filters } from "./data";
import { average, best, percent } from "./StatisticsService";
import { scores, track } from "./PerformanceTrackingService";
import { experimentReport } from "./ExperimentAnalyticsService";

export async function studentAnalytics(studentId: string, f: Filters = {}) {
  const [rows, list] = await Promise.all([getSessions({ ...f, studentIds: [studentId] }), experiments()]);
  const byExperiment = experimentReport(rows, list);
  const completed = byExperiment.filter((e) => e.completed).length;
  return {
    attempted: byExperiment.filter((e) => e.attempts).length, completed,
    completionPercentage: percent(completed, list.length),
    average: average(scores(rows)), highest: best(scores(rows)),
    totalSeconds: rows.reduce((s, r) => s + (r.duration ?? 0), 0),
    recent: rows.slice(-5).reverse(),
    strong: byExperiment.filter((e) => e.average !== null && e.average >= 75).map((e) => e.experiment),
    weak: byExperiment.filter((e) => e.average !== null && e.average < 50).map((e) => e.experiment),
    byExperiment, performance: track(rows),
  };
}
