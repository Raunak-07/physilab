import { BaseExperimentAssessor } from "../BaseExperimentAssessor";

export class SimplePendulumAssessor extends BaseExperimentAssessor {
  constructor() {
    super(
      "Simple Pendulum",
      ["2", "pi", "l", "g", "t"],
      ["t²", "length", "slope", "linear"],
      ["gravity", "9.81", "period", "error"]
    );
  }
}
