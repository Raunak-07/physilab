// AssessmentEngine.ts - Centralized Auto-Assessment dispatcher (HK27-028)

import {
  AssessmentReport,
  DEFAULT_MARKING_CRITERIA,
  ExperimentId,
  MarkingCriteria,
  StudentSubmission,
} from "./types";
import { BaseExperimentAssessor } from "./BaseExperimentAssessor";
import { OhmsLawAssessor } from "./assessors/OhmsLawAssessor";
import { MeterBridgeAssessor } from "./assessors/MeterBridgeAssessor";
import { SimplePendulumAssessor } from "./assessors/SimplePendulumAssessor";
import { NewtonsRingsAssessor } from "./assessors/NewtonsRingsAssessor";
import { SpectrometerAssessor } from "./assessors/SpectrometerAssessor";

export class AssessmentEngine {
  private static readonly assessors: Record<ExperimentId, BaseExperimentAssessor> = {
    "ohms-law": new OhmsLawAssessor(),
    "meter-bridge": new MeterBridgeAssessor(),
    "simple-pendulum": new SimplePendulumAssessor(),
    "newtons-rings": new NewtonsRingsAssessor(),
    spectrometer: new SpectrometerAssessor(),
  };

  static evaluate(
    submission: StudentSubmission,
    criteria: MarkingCriteria = DEFAULT_MARKING_CRITERIA
  ): AssessmentReport {
    const assessor = this.assessors[submission.experiment];
    if (!assessor) {
      throw new Error(`Unsupported experiment: ${submission.experiment}`);
    }
    return assessor.assess(submission, criteria);
  }
}
