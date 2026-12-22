// ErrorCalculationService.ts - Layer 05: Physics Calculation Layer (HK27-028)

export interface ErrorAnalysisResult {
  experimentalValue: number;
  theoreticalValue: number;
  absoluteError: number;
  relativeError: number;
  percentageError: number;
}

export class ErrorCalculationService {
  static calculate(experimental: number, theoretical: number): ErrorAnalysisResult {
    if (!Number.isFinite(experimental) || !Number.isFinite(theoretical)) {
      throw new Error("Experimental and theoretical values must be finite numbers");
    }
    if (theoretical === 0) {
      throw new Error("Theoretical value cannot be zero for relative/percentage error");
    }
    const absoluteError = Math.abs(experimental - theoretical);
    const relativeError = absoluteError / Math.abs(theoretical);
    const percentageError = relativeError * 100;
    return {
      experimentalValue: experimental,
      theoreticalValue: theoretical,
      absoluteError,
      relativeError,
      percentageError,
    };
  }
}
