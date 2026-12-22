// UnitConversionService.ts - Layer 05: Physics Calculation Layer (HK27-028)

export type LengthUnit = "mm" | "cm" | "m";
export type TimeUnit = "ms" | "s" | "min";
export type VoltageUnit = "mV" | "V";
export type CurrentUnit = "mA" | "A";
export type ResistanceUnit = "Ω" | "kΩ";
export type WavelengthUnit = "nm" | "μm" | "mm" | "m";
export type AngleUnit = "deg" | "rad";

export interface DMSAngle {
  degrees: number;
  minutes: number;
  seconds: number;
}

export class UnitConversionService {
  static toMeters(value: number, unit: LengthUnit): number {
    if (!Number.isFinite(value)) throw new Error("Invalid length value");
    switch (unit) {
      case "mm": return value / 1000;
      case "cm": return value / 100;
      case "m": return value;
      default: throw new Error(`Unsupported length unit: ${unit}`);
    }
  }

  static toSeconds(value: number, unit: TimeUnit): number {
    if (!Number.isFinite(value)) throw new Error("Invalid time value");
    switch (unit) {
      case "ms": return value / 1000;
      case "s": return value;
      case "min": return value * 60;
      default: throw new Error(`Unsupported time unit: ${unit}`);
    }
  }

  static toVolts(value: number, unit: VoltageUnit): number {
    if (!Number.isFinite(value)) throw new Error("Invalid voltage value");
    switch (unit) {
      case "mV": return value / 1000;
      case "V": return value;
      default: throw new Error(`Unsupported voltage unit: ${unit}`);
    }
  }

  static toAmperes(value: number, unit: CurrentUnit): number {
    if (!Number.isFinite(value)) throw new Error("Invalid current value");
    switch (unit) {
      case "mA": return value / 1000;
      case "A": return value;
      default: throw new Error(`Unsupported current unit: ${unit}`);
    }
  }

  static toOhms(value: number, unit: ResistanceUnit): number {
    if (!Number.isFinite(value)) throw new Error("Invalid resistance value");
    switch (unit) {
      case "Ω": return value;
      case "kΩ": return value * 1000;
      default: throw new Error(`Unsupported resistance unit: ${unit}`);
    }
  }

  static wavelengthToMeters(value: number, unit: WavelengthUnit): number {
    if (!Number.isFinite(value)) throw new Error("Invalid wavelength value");
    switch (unit) {
      case "nm": return value * 1e-9;
      case "μm": return value * 1e-6;
      case "mm": return value * 1e-3;
      case "m": return value;
      default: throw new Error(`Unsupported wavelength unit: ${unit}`);
    }
  }

  static metersToNanometers(value: number): number {
    return value * 1e9;
  }

  static dmsToDecimalDegrees(dms: DMSAngle): number {
    const sign = dms.degrees < 0 ? -1 : 1;
    return sign * (Math.abs(dms.degrees) + dms.minutes / 60 + dms.seconds / 3600);
  }

  static degToRad(degrees: number): number {
    return (degrees * Math.PI) / 180;
  }

  static radToDeg(radians: number): number {
    return (radians * 180) / Math.PI;
  }
}
