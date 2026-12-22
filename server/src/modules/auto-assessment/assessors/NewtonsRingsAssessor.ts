import { BaseExperimentAssessor } from "../BaseExperimentAssessor";

export class NewtonsRingsAssessor extends BaseExperimentAssessor {
  constructor() {
    super(
      "Newton's Rings",
      ["d", "4", "n", "r", "lambda"],
      ["d²", "ring", "linear", "slope"],
      ["wavelength", "interference", "curvature", "error"]
    );
  }
}
