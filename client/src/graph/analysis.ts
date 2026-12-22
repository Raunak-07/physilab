export type Point = { x: number; y: number };
export const validate = (points: Point[]) => points.filter(p => Number.isFinite(p.x) && Number.isFinite(p.y)).sort((a, b) => a.x - b.x);
export function stats(values: number[]) {
  return values.length ? { min: Math.min(...values), max: Math.max(...values), mean: values.reduce((a, b) => a + b, 0) / values.length } : null;
}
export function regression(points: Point[]) {
  const p = validate(points), n = p.length;
  if (n < 2) return null;
  const mx = p.reduce((a, q) => a + q.x, 0) / n, my = p.reduce((a, q) => a + q.y, 0) / n;
  let sxx = 0, syy = 0, sxy = 0;
  for (const q of p) { sxx += (q.x - mx) ** 2; syy += (q.y - my) ** 2; sxy += (q.x - mx) * (q.y - my); }
  if (!sxx) return null;
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx, r: syy ? sxy / Math.sqrt(sxx * syy) : null };
}
