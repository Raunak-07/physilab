// hand-calculated reference answers, SI units (balance length in cm, angles in degrees)
export const cases = [
  { name: "ohm current", fn: "current", args: [10, 5], expected: 2 },
  { name: "meter bridge X", fn: "meterBridge", args: [10, 40], expected: 15 },
  { name: "pendulum g", fn: "gravity", args: [1, 2.0064093], expected: 9.80665 },
  { name: "Newton's rings wavelength", fn: "wavelength", args: [0.004853864, 10, 1], expected: 589e-9 },
  { name: "prism index", fn: "refractiveIndex", args: [60, 37.1807], expected: 1.5 },
] as const;
export const invalid = [
  { fn: "current", args: [10, 0] }, { fn: "meterBridge", args: [10, 0] },
  { fn: "gravity", args: [1, 0] }, { fn: "wavelength", args: [0.004, 0, 1] },
  { fn: "refractiveIndex", args: [0, 30] },
] as const;
