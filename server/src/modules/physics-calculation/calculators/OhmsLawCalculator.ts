import { UnitConversionService, VoltageUnit, CurrentUnit } from "../services/UnitConversionService";
import { StatisticsService } from "../services/StatisticsService";
import { ErrorCalculationService } from "../services/ErrorCalculationService";
import { CalculationResponse } from "../types";

export interface OhmsLawReading {
  voltage: number;
  voltageUnit?: VoltageUnit;
  current: number;
  currentUnit?: CurrentUnit;
}

export class OhmsLawCalculator {
  static calculate(readings: OhmsLawReading[], theoreticalR?: number): CalculationResponse {
    if (!readings.length) {
      return { experiment: "Ohm's Law", valid: false, error: "No readings provided", inputs: {}, formula: "R = V / I", steps: [] };
    }
    const resistances: number[] = [];
    const points: { x: number; y: number }[] = [];
    const steps = [];

    for (let i = 0; i < readings.length; i++) {
      const r = readings[i];
      const V = UnitConversionService.toVolts(r.voltage, r.voltageUnit ?? "V");
      const I = UnitConversionService.toAmperes(r.current, r.currentUnit ?? "A");
      if (I <= 0) {
        return { experiment: "Ohm's Law", valid: false, error: `Reading ${i + 1}: Current must be greater than zero`, inputs: { readings }, formula: "R = V / I", steps: [] };
      }
      const R = V / I;
      resistances.push(R);
      points.push({ x: I, y: V });
      steps.push({ label: `Reading ${i + 1}`, expression: `R = ${V.toFixed(4)} V / ${I.toFixed(4)} A = ${R.toFixed(4)} Ω` });
    }

    const avgR = StatisticsService.mean(resistances);
    const stdDev = StatisticsService.standardDeviation(resistances);
    if (points.length >= 2) {
      const { slope } = StatisticsService.linearRegression(points);
      steps.push({ label: "V-I Graph Slope", expression: `R_slope = ${slope.toFixed(4)} Ω` });
    }

    return {
      experiment: "Ohm's Law",
      valid: true,
      inputs: { readings, theoreticalR },
      formula: "R = V / I",
      steps,
      result: avgR,
      average: avgR,
      standardDeviation: stdDev,
      unit: "Ω",
      errorAnalysis: theoreticalR !== undefined && theoreticalR !== 0 ? ErrorCalculationService.calculate(avgR, theoreticalR) : undefined,
    };
  }
}
