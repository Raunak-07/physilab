import { BaseExperimentAssessor } from "../BaseExperimentAssessor";

export class OhmsLawAssessor extends BaseExperimentAssessor {
  constructor() {
    super(
      "Ohm's Law",
      ["v", "i", "r"],
      ["linear", "slope", "resistance", "origin"],
      ["ohmic", "proportional", "resistance", "error"]
    );
  }
}
