import { UnitConversionService, DMSAngle } from "../services/UnitConversionService";
import { StatisticsService } from "../services/StatisticsService";
import { ErrorCalculationService } from "../services/ErrorCalculationService";
import { CalculationResponse } from "../types";

export interface SpectrometerReading {
  prismAngleDeg: number | DMSAngle;
  minDeviationDeg: number | DMSAngle;
}

export class SpectrometerCalculator {
  static calculate(readings: SpectrometerReading[], referenceMu?: number): CalculationResponse {
    if (!readings.length) {
      return { experiment: "Spectrometer and Prism", valid: false, error: "No readings provided", inputs: {}, formula: "μ = sin((A + Dm)/2) / sin(A/2)", steps: [] };
    }
    const muValues: number[] = [];
    const steps = [];

    for (let i = 0; i < readings.length; i++) {
      const r = readings[i];
      const A = typeof r.prismAngleDeg === "number" ? r.prismAngleDeg : UnitConversionService.dmsToDecimalDegrees(r.prismAngleDeg);
      const Dm = typeof r.minDeviationDeg === "number" ? r.minDeviationDeg : UnitConversionService.dmsToDecimalDegrees(r.minDeviationDeg);
      if (A <= 0 || A >= 180 || Dm <= 0 || Dm >= 180) {
        return { experiment: "Spectrometer and Prism", valid: false, error: `Reading ${i + 1}: Prism angle A and Dm must be between 0° and 180°`, inputs: { readings }, formula: "μ = sin((A + Dm)/2) / sin(A/2)", steps: [] };
      }
      const mu = Math.sin(UnitConversionService.degToRad((A + Dm) / 2)) / Math.sin(UnitConversionService.degToRad(A / 2));
      muValues.push(mu);
      steps.push({ label: `Reading ${i + 1}`, expression: `μ = sin((${A.toFixed(3)}° + ${Dm.toFixed(3)}°)/2) / sin(${A.toFixed(3)}°/2) = ${mu.toFixed(4)}` });
    }

    const avgMu = StatisticsService.mean(muValues);
    return {
      experiment: "Spectrometer and Prism",
      valid: true,
      inputs: { readings, referenceMu },
      formula: "μ = sin((A + Dm)/2) / sin(A/2)",
      steps,
      result: avgMu,
      average: avgMu,
      standardDeviation: StatisticsService.standardDeviation(muValues),
      unit: "(dimensionless)",
      errorAnalysis: referenceMu !== undefined && referenceMu !== 0 ? ErrorCalculationService.calculate(avgMu, referenceMu) : undefined,
    };
  }
}
