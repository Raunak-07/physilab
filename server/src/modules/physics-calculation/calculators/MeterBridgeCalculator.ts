import { UnitConversionService, ResistanceUnit } from "../services/UnitConversionService";
import { StatisticsService } from "../services/StatisticsService";
import { ErrorCalculationService } from "../services/ErrorCalculationService";
import { CalculationResponse } from "../types";

export interface MeterBridgeReading {
  knownResistance: number;
  resistanceUnit?: ResistanceUnit;
  balanceLengthCm: number;
}

export class MeterBridgeCalculator {
  static calculate(readings: MeterBridgeReading[], theoreticalX?: number): CalculationResponse {
    if (!readings.length) {
      return { experiment: "Meter Bridge", valid: false, error: "No readings provided", inputs: {}, formula: "X = R(100 - l) / l", steps: [] };
    }
    const unknowns: number[] = [];
    const steps = [];

    for (let i = 0; i < readings.length; i++) {
      const r = readings[i];
      const R = UnitConversionService.toOhms(r.knownResistance, r.resistanceUnit ?? "Ω");
      const l = r.balanceLengthCm;
      if (R <= 0) return { experiment: "Meter Bridge", valid: false, error: `Reading ${i + 1}: Known resistance must be > 0`, inputs: { readings }, formula: "X = R(100 - l) / l", steps: [] };
      if (l <= 0 || l >= 100) return { experiment: "Meter Bridge", valid: false, error: `Reading ${i + 1}: Balance length must be strictly between 0 and 100 cm`, inputs: { readings }, formula: "X = R(100 - l) / l", steps: [] };
      const X = (R * (100 - l)) / l;
      unknowns.push(X);
      steps.push({ label: `Reading ${i + 1}`, expression: `X = ${R.toFixed(3)} × (100 - ${l}) / ${l} = ${X.toFixed(4)} Ω` });
    }

    const avgX = StatisticsService.mean(unknowns);
    return {
      experiment: "Meter Bridge",
      valid: true,
      inputs: { readings, theoreticalX },
      formula: "X = R(100 - l) / l",
      steps,
      result: avgX,
      average: avgX,
      standardDeviation: StatisticsService.standardDeviation(unknowns),
      unit: "Ω",
      errorAnalysis: theoreticalX !== undefined && theoreticalX !== 0 ? ErrorCalculationService.calculate(avgX, theoreticalX) : undefined,
    };
  }
}
