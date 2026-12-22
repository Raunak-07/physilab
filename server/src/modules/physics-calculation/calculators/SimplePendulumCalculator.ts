import { UnitConversionService, LengthUnit, TimeUnit } from "../services/UnitConversionService";
import { StatisticsService } from "../services/StatisticsService";
import { ErrorCalculationService } from "../services/ErrorCalculationService";
import { CalculationResponse } from "../types";

export interface PendulumReading {
  length: number;
  lengthUnit?: LengthUnit;
  totalTime: number;
  timeUnit?: TimeUnit;
  oscillations: number;
}

export class SimplePendulumCalculator {
  static calculate(readings: PendulumReading[], standardG = 9.81): CalculationResponse {
    if (!readings.length) {
      return { experiment: "Simple Pendulum", valid: false, error: "No readings provided", inputs: {}, formula: "g = 4π²L / T²", steps: [] };
    }
    const gValues: number[] = [];
    const steps = [];

    for (let i = 0; i < readings.length; i++) {
      const r = readings[i];
      const L = UnitConversionService.toMeters(r.length, r.lengthUnit ?? "m");
      const t = UnitConversionService.toSeconds(r.totalTime, r.timeUnit ?? "s");
      if (L <= 0 || t <= 0 || r.oscillations <= 0) {
        return { experiment: "Simple Pendulum", valid: false, error: `Reading ${i + 1}: L, t, and oscillation count must be positive`, inputs: { readings }, formula: "g = 4π²L / T²", steps: [] };
      }
      const T = t / r.oscillations;
      const g = (4 * Math.PI * Math.PI * L) / (T * T);
      gValues.push(g);
      steps.push({ label: `Reading ${i + 1}`, expression: `T = ${T.toFixed(4)} s; g = 4π²(${L.toFixed(4)}) / (${T.toFixed(4)})² = ${g.toFixed(4)} m/s²` });
    }

    const avgG = StatisticsService.mean(gValues);
    return {
      experiment: "Simple Pendulum",
      valid: true,
      inputs: { readings, standardG },
      formula: "g = 4π²L / T²",
      steps,
      result: avgG,
      average: avgG,
      standardDeviation: StatisticsService.standardDeviation(gValues),
      unit: "m/s²",
      errorAnalysis: ErrorCalculationService.calculate(avgG, standardG),
    };
  }
}
