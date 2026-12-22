import { BaseExperimentAssessor } from "../BaseExperimentAssessor";

export class SpectrometerAssessor extends BaseExperimentAssessor {
  constructor() {
    super(
      "Spectrometer and Prism",
      ["sin", "a", "dm", "mu"],
      ["minimum deviation", "angle", "curve"],
      ["refractive index", "minimum deviation", "prism", "error"]
    );
  }
}
