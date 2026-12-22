const round = (n: number) => Math.round(n * 100) / 100;
export const average = (a: number[]) => a.length ? round(a.reduce((s, n) => s + n, 0) / a.length) : null;
export const best = (a: number[]) => a.length ? Math.max(...a) : null;
export const percent = (part: number, whole: number) => whole ? round(part / whole * 100) : 0;
/** change in score points, first to latest attempt */
export const improvement = (a: number[]) => a.length > 1 ? round(a[a.length - 1] - a[0]) : null;
export const histogram = (a: number[]) => Array.from({ length: 10 }, (_, i) => ({
  range: `${i * 10}-${i * 10 + 10}`,
  count: a.filter((n) => Math.min(9, Math.floor(n / 10)) === i).length,
}));
