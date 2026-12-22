// types.ts - Shared interfaces for Layer 05

import { ErrorAnalysisResult } from "./services/ErrorCalculationService";

export interface CalculationStep {
  label: string;
  expression: string;
}

export interface CalculationResponse<T = number> {
  experiment: string;
  valid: boolean;
  error?: string;
  inputs: Record<string, unknown>;
  formula: string;
  steps: CalculationStep[];
  result?: T;
  unit?: string;
  average?: number;
  standardDeviation?: number;
  errorAnalysis?: ErrorAnalysisResult;
}
