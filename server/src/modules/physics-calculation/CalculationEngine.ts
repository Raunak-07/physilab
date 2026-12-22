// CalculationEngine.ts - Centralized dispatcher for Layer 05 (HK27-028)

import { OhmsLawCalculator, OhmsLawReading } from "./calculators/OhmsLawCalculator";
import { MeterBridgeCalculator, MeterBridgeReading } from "./calculators/MeterBridgeCalculator";
import { SimplePendulumCalculator, PendulumReading } from "./calculators/SimplePendulumCalculator";
import { NewtonsRingsCalculator, NewtonsRingReading } from "./calculators/NewtonsRingsCalculator";
import { SpectrometerCalculator, SpectrometerReading } from "./calculators/SpectrometerCalculator";
import { LengthUnit } from "./services/UnitConversionService";
import { CalculationResponse } from "./types";

export type ExperimentType =
  | "ohms-law"
  | "meter-bridge"
  | "simple-pendulum"
  | "newtons-rings"
  | "spectrometer";

export class CalculationEngine {
  static run(experiment: ExperimentType, payload: any): CalculationResponse {
    switch (experiment) {
      case "ohms-law":
        return OhmsLawCalculator.calculate(payload.readings as OhmsLawReading[], payload.theoreticalR);
      case "meter-bridge":
        return MeterBridgeCalculator.calculate(payload.readings as MeterBridgeReading[], payload.theoreticalX);
      case "simple-pendulum":
        return SimplePendulumCalculator.calculate(payload.readings as PendulumReading[], payload.standardG);
      case "newtons-rings":
        return NewtonsRingsCalculator.calculate(
          payload.readings as NewtonsRingReading[],
          payload.radiusOfCurvature,
          payload.radiusUnit as LengthUnit,
          payload.referenceWavelengthNm
        );
      case "spectrometer":
        return SpectrometerCalculator.calculate(payload.readings as SpectrometerReading[], payload.referenceMu);
      default:
        return { experiment: String(experiment), valid: false, error: `Unknown experiment type: ${experiment}`, inputs: payload, formula: "", steps: [] };
    }
  }
}
