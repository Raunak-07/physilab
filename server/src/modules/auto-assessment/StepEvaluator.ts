// StepEvaluator.ts - Evaluates intermediate mathematical working & hints

import { StepSubmission, StepEvaluationResult } from "./types";
import { normalizeUnit, validateNumericAnswer, validateTextKeywords } from "./AnswerValidator";

export function evaluateSteps(steps: StepSubmission[]): {
  evaluations: StepEvaluationResult[];
  scoreRatio: number;
  mistakes: string[];
  hints: string[];
} {
  if (!steps.length) {
    return {
      evaluations: [],
      scoreRatio: 0,
      mistakes: ["No mathematical calculation steps were submitted."],
      hints: ["Show your formula substitution and intermediate values before the final answer."],
    };
  }

  const evaluations: StepEvaluationResult[] = [];
  const mistakes: string[] = [];
  const hints: string[] = [];
  let totalPoints = 0;

  for (const step of steps) {
    const formulaCheck = validateTextKeywords(
      step.formulaUsed,
      step.formulaUsed ? [] : ["__missing__"]
    );
    const formulaCorrect = Boolean(step.formulaUsed && step.formulaUsed.trim().length > 0);

    const numCheck = validateNumericAnswer(
      step.studentValue,
      step.expectedValue,
      step.unit,
      step.expectedUnit,
      step.tolerance ?? 5
    );

    const valueCorrect = numCheck.isValidNumber && numCheck.valueMatches;
    const unitCorrect = !step.expectedUnit || normalizeUnit(step.unit) === normalizeUnit(step.expectedUnit);

    let stepScore = 0;
    if (formulaCorrect) stepScore += 0.2;
    if (valueCorrect) stepScore += 0.6;
    if (unitCorrect) stepScore += 0.2;
    totalPoints += stepScore;

    const passed = valueCorrect && unitCorrect;
    const diagnosisParts: string[] = [];
    if (!formulaCorrect) diagnosisParts.push("missing formula reference");
    if (!numCheck.isPresent) diagnosisParts.push("missing intermediate value");
    else if (!valueCorrect) diagnosisParts.push(numCheck.message);
    if (!unitCorrect) diagnosisParts.push(`unit mismatch (expected ${step.expectedUnit})`);

    const diagnosis = passed ? "Step verified." : diagnosisParts.join("; ");
    const hint = passed ? "" : numCheck.hint;

    if (!passed) {
      mistakes.push(`${step.stepName}: ${diagnosis}`);
      if (hint && !hints.includes(hint)) hints.push(hint);
    }

    evaluations.push({
      stepName: step.stepName,
      passed,
      valueCorrect,
      unitCorrect,
      formulaCorrect,
      diagnosis,
      hint,
    });
  }

  return {
    evaluations,
    scoreRatio: totalPoints / steps.length,
    mistakes,
    hints,
  };
}
