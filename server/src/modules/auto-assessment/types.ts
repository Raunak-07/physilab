// types.ts - Layer 06: Auto-Assessment Layer (HK27-028)

export type ExperimentId =
  | "ohms-law"
  | "meter-bridge"
  | "simple-pendulum"
  | "newtons-rings"
  | "spectrometer";

export interface MarkingCriteria {
  experimentalReadings: number;   // default 20
  formulaSelection: number;         // default 15
  mathematicalCalculations: number; // default 25
  graphInterpretation: number;      // default 15
  finalResultAndUnits: number;      // default 15
  conclusionAndUnderstanding: number; // default 10
}

export const DEFAULT_MARKING_CRITERIA: MarkingCriteria = {
  experimentalReadings: 20,
  formulaSelection: 15,
  mathematicalCalculations: 25,
  graphInterpretation: 15,
  finalResultAndUnits: 15,
  conclusionAndUnderstanding: 10,
};

export interface StepSubmission {
  stepName: string;
  formulaUsed?: string;
  substitution?: string;
  studentValue?: number;
  expectedValue?: number;
  unit?: string;
  expectedUnit?: string;
  tolerance?: number;
}

export interface GraphSubmission {
  required: boolean;
  slope?: number;
  expectedSlope?: number;
  slopeTolerance?: number;
  interpretation?: string;
  expectedKeywords?: string[];
}

export interface StudentSubmission {
  experiment: ExperimentId;
  studentId: string;
  attemptNumber: number;
  readingsCount: number;
  expectedMinReadings?: number;
  readingsValid?: boolean;
  formulaSelected?: string;
  expectedFormulaKeywords?: string[];
  steps: StepSubmission[];
  finalValue?: number;
  expectedFinalValue?: number;
  finalTolerance?: number;
  finalUnit?: string;
  expectedUnit?: string;
  graph?: GraphSubmission;
  conclusion?: string;
  conclusionKeywords?: string[];
  percentageError?: number;
  maxAcceptableErrorPercent?: number;
}

export interface CriterionBreakdown {
  criterion: keyof MarkingCriteria;
  label: string;
  awarded: number;
  maxMarks: number;
  notes: string[];
}

export interface StepEvaluationResult {
  stepName: string;
  passed: boolean;
  valueCorrect: boolean;
  unitCorrect: boolean;
  formulaCorrect: boolean;
  diagnosis: string;
  hint: string;
}

export interface AssessmentReport {
  experiment: ExperimentId;
  studentId: string;
  attemptNumber: number;
  totalMarks: number;
  maxMarks: number;
  percentage: number;
  breakdown: CriterionBreakdown[];
  stepEvaluations: StepEvaluationResult[];
  mistakes: string[];
  hints: string[];
  feedback: string;
}
