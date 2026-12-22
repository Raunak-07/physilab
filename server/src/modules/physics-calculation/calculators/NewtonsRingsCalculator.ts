import { UnitConversionService, LengthUnit } from "../services/UnitConversionService";
import { StatisticsService } from "../services/StatisticsService";
import { ErrorCalculationService } from "../services/ErrorCalculationService";
import { CalculationResponse } from "../types";

export interface NewtonsRingReading {
  ringNumber: number;
  diameter: number;
  diameterUnit?: LengthUnit;
}

export class NewtonsRingsCalculator {
  static calculate(
    readings: NewtonsRingReading[],
    radiusOfCurvature: number,
    radiusUnit: LengthUnit = "m",
    referenceWavelengthNm?: number
  ): CalculationResponse {
    const R = UnitConversionService.toMeters(radiusOfCurvature, radiusUnit);
    if (R <= 0) return { experiment: "Newton's Rings", valid: false, error: "Radius of curvature R must be positive", inputs: { readings, radiusOfCurvature }, formula: "λ = Dₙ² / (4nR)", steps: [] };
    if (!readings.length) return { experiment: "Newton's Rings", valid: false, error: "No readings provided", inputs: {}, formula: "λ = Dₙ² / (4nR)", steps: [] };

    const wavelengthsNm: number[] = [];
    const steps = [];

    for (let i = 0; i < readings.length; i++) {
      const r = readings[i];
      if (r.ringNumber <= 0 || r.diameter <= 0) {
        return { experiment: "Newton's Rings", valid: false, error: `Reading ${i + 1}: ring number n and diameter must be positive`, inputs: { readings }, formula: "λ = Dₙ² / (4nR)", steps: [] };
      }
      const D = UnitConversionService.toMeters(r.diameter, r.diameterUnit ?? "mm");
      const lambdaM = (D * D) / (4 * r.ringNumber * R);
      const lambdaNm = UnitConversionService.metersToNanometers(lambdaM);
      wavelengthsNm.push(lambdaNm);
      steps.push({ label: `Ring n=${r.ringNumber}`, expression: `λ = (${D.toExponential(3)})² / (4 × ${r.ringNumber} × ${R.toFixed(4)}) = ${lambdaNm.toFixed(2)} nm` });
    }

    const avgLambdaNm = StatisticsService.mean(wavelengthsNm);
    return {
      experiment: "Newton's Rings",
      valid: true,
      inputs: { readings, radiusOfCurvature, radiusUnit, referenceWavelengthNm },
      formula: "λ = Dₙ² / (4nR)",
      steps,
      result: avgLambdaNm,
      average: avgLambdaNm,
      standardDeviation: StatisticsService.standardDeviation(wavelengthsNm),
      unit: "nm",
      errorAnalysis: referenceWavelengthNm !== undefined && referenceWavelengthNm !== 0 ? ErrorCalculationService.calculate(avgLambdaNm, referenceWavelengthNm) : undefined,
    };
  }
}
