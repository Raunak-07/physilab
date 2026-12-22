// AnswerValidator.ts - Intelligent numerical, unit, formula & text validation

export interface NumericValidationResult {
  isPresent: boolean;
  isValidNumber: boolean;
  valueMatches: boolean;
  unitMatches: boolean;
  relativeDifference?: number;
  message: string;
  hint: string;
}

export function normalizeUnit(unit?: string): string {
  if (!unit) return "";
  return unit
    .trim()
    .toLowerCase()
    .replace(/ohms?/g, "ω")
    .replace(/ohm/g, "ω")
    .replace(/volts?/g, "v")
    .replace(/amps?|amperes?/g, "a")
    .replace(/seconds?/g, "s")
    .replace(/meters?/g, "m")
    .replace(/m\/s\^2|m\.s\^-2|m·s⁻²/g, "m/s²")
    .replace(/nanometers?/g, "nm")
    .replace(/\s+/g, "");
}

export function validateNumericAnswer(
  studentValue: number | undefined,
  expectedValue: number | undefined,
  studentUnit: string | undefined,
  expectedUnit: string | undefined,
  tolerancePercent = 5
): NumericValidationResult {
  if (studentValue === undefined || studentValue === null || Number.isNaN(studentValue)) {
    return {
      isPresent: false,
      isValidNumber: false,
      valueMatches: false,
      unitMatches: false,
      message: "Missing numerical answer.",
      hint: "Enter a numeric value calculated from your experimental data.",
    };
  }
  if (!Number.isFinite(studentValue)) {
    return {
      isPresent: true,
      isValidNumber: false,
      valueMatches: false,
      unitMatches: false,
      message: "Answer is not a finite number.",
      hint: "Check for division by zero or invalid substitutions.",
    };
  }

  const normStudentUnit = normalizeUnit(studentUnit);
  const normExpectedUnit = normalizeUnit(expectedUnit);
  const unitMatches = !normExpectedUnit || normStudentUnit === normExpectedUnit;

  if (expectedValue === undefined || !Number.isFinite(expectedValue)) {
    return {
      isPresent: true,
      isValidNumber: true,
      valueMatches: true,
      unitMatches,
      message: unitMatches ? "Recorded." : `Check unit: expected ${expectedUnit}.`,
      hint: `Verify SI units (${expectedUnit ?? "dimensionless"}).`,
    };
  }

  const denom = Math.abs(expectedValue) > 1e-12 ? Math.abs(expectedValue) : 1;
  const relDiff = (Math.abs(studentValue - expectedValue) / denom) * 100;
  const valueMatches = relDiff <= tolerancePercent;

  return {
    isPresent: true,
    isValidNumber: true,
    valueMatches,
    unitMatches,
    relativeDifference: relDiff,
    message: valueMatches
      ? unitMatches
        ? "Correct value and unit."
        : `Value is within tolerance, but unit should be ${expectedUnit}.`
      : `Value deviates by ${relDiff.toFixed(1)}% from expected (${expectedValue}).`,
    hint: valueMatches
      ? `Include the correct unit (${expectedUnit}).`
      : "Re-check formula substitution, unit conversions, and squaring/averaging steps.",
  };
}

export function validateTextKeywords(
  text: string | undefined,
  keywords: string[] = []
): { present: boolean; matchedCount: number; total: number; ratio: number } {
  const cleaned = (text || "").trim().toLowerCase();
  if (!cleaned) {
    return { present: false, matchedCount: 0, total: keywords.length, ratio: 0 };
  }
  if (!keywords.length) {
    return { present: true, matchedCount: 1, total: 1, ratio: 1 };
  }
  const matched = keywords.filter((kw) => cleaned.includes(kw.toLowerCase())).length;
  return {
    present: true,
    matchedCount: matched,
    total: keywords.length,
    ratio: matched / keywords.length,
  };
}
