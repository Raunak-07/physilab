import { BaseExperimentAssessor } from "../BaseExperimentAssessor";

export class MeterBridgeAssessor extends BaseExperimentAssessor {
  constructor() {
    super(
      "Meter Bridge",
      ["100", "l", "r", "x"],
      ["balance", "null", "linear"],
      ["unknown resistance", "null point", "error"]
    );
  }
}
