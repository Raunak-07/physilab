import type { Row } from "./data";
import { average, best, percent } from "./StatisticsService";
import { scores, track } from "./PerformanceTrackingService";

function accuracy(rows: Row[], key: string) {
  return average(rows.flatMap((r) => r.components[key]?.max ? [percent(r.components[key].score, r.components[key].max)] : []));
}
export function experimentReport(all: Row[], list: { id: string; experiment_name: string }[]) {
  return list.map((e) => {
    const rows = all.filter((r) => r.experimentId === e.id), s = scores(rows);
    return {
      experimentId: e.id, experiment: e.experiment_name, attempts: rows.length,
      completed: rows.some((r) => r.status === "COMPLETED"),
      average: average(s), best: best(s), latest: s.at(-1) ?? null,
      averageSeconds: average(rows.flatMap((r) => r.status === "COMPLETED" && r.duration !== null ? [r.duration] : [])),
      calculationAccuracy: accuracy(rows, "calculation"),
      readingAccuracy: accuracy(rows, "reading"),
      graphPerformance: accuracy(rows, "graph"),
      feedback: [...rows].reverse().find((r) => r.feedback)?.feedback ?? null,
      // per student, so different students are never compared as attempts
      trend: new Set(rows.map((r) => r.studentId)).size === 1 ? track(rows).trend : null,
    };
  });
}
