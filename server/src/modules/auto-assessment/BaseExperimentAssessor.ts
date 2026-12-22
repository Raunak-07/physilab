// BaseExperimentAssessor.ts - Shared evaluation logic with configurable criteria

import {
  AssessmentReport,
  CriterionBreakdown,
  DEFAULT_MARKING_CRITERIA,
  MarkingCriteria,
  StudentSubmission,
} from "./types";
import { evaluateSteps } from "./StepEvaluator";
import { validateNumericAnswer, validateTextKeywords } from "./AnswerValidator";

export abstract class BaseExperimentAssessor {
  constructor(
    public readonly experimentName: string,
    public readonly defaultFormulaKeywords: string[],
    public readonly defaultGraphKeywords: string[],
    public readonly defaultConclusionKeywords: string[]
  ) {}

  assess(
    submission: StudentSubmission,
    criteria: MarkingCriteria = DEFAULT_MARKING_CRITERIA
  ): AssessmentReport {
    const mistakes: string[] = [];
    const hints: string[] = [];
    const breakdown: CriterionBreakdown[] = [];

    // 1. Experimental readings
    const minReadings = submission.expectedMinReadings ?? 5;
    const readingsValid = submission.readingsValid ?? submission.readingsCount >= minReadings;
    const readingsRatio =
      submission.readingsCount === 0
        ? 0
        : Math.min(1, submission.readingsCount / minReadings) * (readingsValid ? 1 : 0.6);
    const readingsAwarded = Number((readingsRatio * criteria.experimentalReadings).toFixed(2));
    const readingNotes: string[] = [];
    if (submission.readingsCount < minReadings) {
      readingNotes.push(`Recorded ${submission.readingsCount}/${minReadings} recommended readings.`);
      mistakes.push(`Insufficient readings (${submission.readingsCount} of ${minReadings}).`);
      hints.push("Take readings across a wider range of the independent variable.");
    } else {
      readingNotes.push(`Recorded ${submission.readingsCount} readings.`);
    }
    breakdown.push({
      criterion: "experimentalReadings",
      label: "Experimental readings",
      awarded: readingsAwarded,
      maxMarks: criteria.experimentalReadings,
      notes: readingNotes,
    });

    // 2. Formula selection
    const formulaKw = submission.expectedFormulaKeywords?.length
      ? submission.expectedFormulaKeywords
      : this.defaultFormulaKeywords;
    const formulaCheck = validateTextKeywords(submission.formulaSelected, formulaKw);
    const formulaRatio = formulaCheck.present ? Math.max(0.4, formulaCheck.ratio) : 0;
    const formulaAwarded = Number((formulaRatio * criteria.formulaSelection).toFixed(2));
    const formulaNotes: string[] = [];
    if (!formulaCheck.present) {
      formulaNotes.push("Formula not selected.");
      mistakes.push("Missing formula selection.");
      hints.push(`Select the standard formula for ${this.experimentName}.`);
    } else if (formulaCheck.ratio < 1) {
      formulaNotes.push("Partial formula match.");
      hints.push("Double-check symbols and variable placement in the formula.");
    } else {
      formulaNotes.push("Formula matches experiment.");
    }
    breakdown.push({
      criterion: "formulaSelection",
      label: "Formula selection",
      awarded: formulaAwarded,
      maxMarks: criteria.formulaSelection,
      notes: formulaNotes,
    });

    // 3. Mathematical calculations (step-by-step)
    const stepResult = evaluateSteps(submission.steps || []);
    mistakes.push(...stepResult.mistakes);
    for (const h of stepResult.hints) if (!hints.includes(h)) hints.push(h);
    const calcAwarded = Number((stepResult.scoreRatio * criteria.mathematicalCalculations).toFixed(2));
    breakdown.push({
      criterion: "mathematicalCalculations",
      label: "Mathematical calculations",
      awarded: calcAwarded,
      maxMarks: criteria.mathematicalCalculations,
      notes: [`Evaluated ${submission.steps.length} calculation step(s).`],
    });

    // 4. Graph interpretation (excluded if not required)
    const graphRequired = submission.graph?.required ?? true;
    const maxGraphMarks = graphRequired ? criteria.graphInterpretation : 0;
    let graphAwarded = 0;
    const graphNotes: string[] = [];
    if (!graphRequired) {
      graphNotes.push("Graph plotting not required for this submission (excluded from total).");
    } else {
      const gKw = submission.graph?.expectedKeywords?.length
        ? submission.graph.expectedKeywords
        : this.defaultGraphKeywords;
      const gText = validateTextKeywords(submission.graph?.interpretation, gKw);
      let slopeOk = true;
      if (
        submission.graph?.slope !== undefined &&
        submission.graph?.expectedSlope !== undefined
      ) {
        const tol = submission.graph.slopeTolerance ?? 10;
        const denom = Math.abs(submission.graph.expectedSlope) || 1;
        slopeOk =
          (Math.abs(submission.graph.slope - submission.graph.expectedSlope) / denom) * 100 <= tol;
      }
      const gRatio = (gText.present ? 0.5 * Math.max(0.4, gText.ratio) : 0) + (slopeOk ? 0.5 : 0);
      graphAwarded = Number((gRatio * maxGraphMarks).toFixed(2));
      if (!slopeOk) {
        mistakes.push("Graph slope deviates from expected linear fit.");
        hints.push("Verify axis scaling and units before computing the slope.");
      }
      graphNotes.push(
        gText.present
          ? `Slope check: ${slopeOk ? "OK" : "Needs review"}; interpretation match: ${gText.matchedCount}/${gText.total}.`
          : "Graph interpretation missing."
      );
    }
    breakdown.push({
      criterion: "graphInterpretation",
      label: "Graph interpretation",
      awarded: graphAwarded,
      maxMarks: maxGraphMarks,
      notes: graphNotes,
    });

    // 5. Final result and units
    const finalCheck = validateNumericAnswer(
      submission.finalValue,
      submission.expectedFinalValue,
      submission.finalUnit,
      submission.expectedUnit,
      submission.finalTolerance ?? 5
    );
    let finalRatio = 0;
    if (finalCheck.valueMatches) finalRatio += 0.7;
    if (finalCheck.unitMatches) finalRatio += 0.3;
    const finalAwarded = Number((finalRatio * criteria.finalResultAndUnits).toFixed(2));
    const finalNotes: string[] = [finalCheck.message];
    if (!finalCheck.valueMatches || !finalCheck.unitMatches) {
      mistakes.push(`Final result: ${finalCheck.message}`);
      if (!hints.includes(finalCheck.hint)) hints.push(finalCheck.hint);
    }
    if (
      submission.percentageError !== undefined &&
      submission.maxAcceptableErrorPercent !== undefined &&
      submission.percentageError > submission.maxAcceptableErrorPercent
    ) {
      finalNotes.push(
        `Percentage error (${submission.percentageError.toFixed(1)}%) exceeds threshold (${submission.maxAcceptableErrorPercent}%).`
      );
    }
    breakdown.push({
      criterion: "finalResultAndUnits",
      label: "Final result and units",
      awarded: finalAwarded,
      maxMarks: criteria.finalResultAndUnits,
      notes: finalNotes,
    });

    // 6. Conclusion and understanding
    const cKw = submission.conclusionKeywords?.length
      ? submission.conclusionKeywords
      : this.defaultConclusionKeywords;
    const cCheck = validateTextKeywords(submission.conclusion, cKw);
    const concRatio = cCheck.present ? Math.max(0.4, cCheck.ratio) : 0;
    const concAwarded = Number((concRatio * criteria.conclusionAndUnderstanding).toFixed(2));
    const concNotes: string[] = [
      cCheck.present
        ? `Conclusion covers ${cCheck.matchedCount}/${cCheck.total} key concepts.`
        : "Conclusion missing.",
    ];
    if (!cCheck.present) {
      mistakes.push("Missing conclusion / physical interpretation.");
      hints.push("Summarize the verified law, computed value, and primary error sources.");
    }
    breakdown.push({
      criterion: "conclusionAndUnderstanding",
      label: "Conclusion and understanding",
      awarded: concAwarded,
      maxMarks: criteria.conclusionAndUnderstanding,
      notes: concNotes,
    });

    const totalMarks = Number(breakdown.reduce((s, b) => s + b.awarded, 0).toFixed(2));
    const maxMarks = Number(breakdown.reduce((s, b) => s + b.maxMarks, 0).toFixed(2));
    const percentage = maxMarks > 0 ? Number(((totalMarks / maxMarks) * 100).toFixed(1)) : 0;

    const feedback =
      percentage >= 85
        ? `Strong submission for ${this.experimentName}. Measurements, working, and conclusion are consistent.`
        : percentage >= 60
        ? `Satisfactory attempt at ${this.experimentName}. Review the flagged steps and unit checks to improve accuracy.`
        : `Needs revision for ${this.experimentName}. Re-check readings, formula substitution, and final units.`;

    return {
      experiment: submission.experiment,
      studentId: submission.studentId,
      attemptNumber: submission.attemptNumber,
      totalMarks,
      maxMarks,
      percentage,
      breakdown,
      stepEvaluations: stepResult.evaluations,
      mistakes,
      hints,
      feedback,
    };
  }
}
