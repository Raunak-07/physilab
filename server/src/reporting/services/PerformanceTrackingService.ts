import type { Row } from "./data";
import { improvement } from "./StatisticsService";
export const scores = (rows: Row[]) => rows.flatMap((r) => r.score === null ? [] : [r.score]);
export function track(rows: Row[]) {
  const change = improvement(scores(rows));
  return {
    history: rows.map((r) => ({ date: r.date, experiment: r.experiment, attempt: r.attempt, score: r.score })),
    change,
    trend: change === null ? "insufficient data" : change > 0 ? "improving" : change < 0 ? "declining" : "steady",
  };
}
