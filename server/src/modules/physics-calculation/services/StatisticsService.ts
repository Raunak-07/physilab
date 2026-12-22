// StatisticsService.ts - Layer 05: Physics Calculation Layer (HK27-028)

export interface LinearRegressionResult {
  slope: number;
  intercept: number;
}

export class StatisticsService {
  static mean(values: number[]): number {
    if (!values.length) throw new Error("Cannot calculate mean of empty array");
    const sum = values.reduce((acc, v) => acc + v, 0);
    return sum / values.length;
  }

  static standardDeviation(values: number[]): number {
    if (values.length < 2) return 0;
    const avg = this.mean(values);
    const variance =
      values.reduce((acc, v) => acc + Math.pow(v - avg, 2), 0) / (values.length - 1);
    return Math.sqrt(variance);
  }

  static linearRegression(points: { x: number; y: number }[]): LinearRegressionResult {
    if (points.length < 2) {
      throw new Error("At least two points are required for linear regression");
    }
    const mx = this.mean(points.map((p) => p.x));
    const my = this.mean(points.map((p) => p.y));
    const den = points.reduce((acc, p) => acc + Math.pow(p.x - mx, 2), 0);
    if (den === 0) throw new Error("Cannot fit a vertical line (zero variance in X)");
    const num = points.reduce((acc, p) => acc + (p.x - mx) * (p.y - my), 0);
    const slope = num / den;
    const intercept = my - slope * mx;
    return { slope, intercept };
  }
}
