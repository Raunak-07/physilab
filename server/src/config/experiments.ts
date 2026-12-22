type Range = [unit: string, min: number, max: number];
export type Def = { name: string; aim: string; theory: string; apparatus: string[]; procedure: string[]; formulas: string[]; difficulty: string; minutes: number; parameters: Record<string, Range>; measured: Record<string, Range>; optional?: Record<string, Range> };
const def = (name: string, aim: string, theory: string, apparatus: string, procedure: string, formulas: string[], difficulty: string, minutes: number, parameters: Def['parameters'], measured: Def['measured']): Def =>
  ({ name, aim, theory, apparatus: apparatus.split(', '), procedure: procedure.split('. '), formulas, difficulty, minutes, parameters, measured });

export const EXPERIMENTS: Record<string, Def> = {
  'ohms-law': def('Ohm’s Law', 'Determine an unknown resistance', 'At constant temperature, current through a conductor is proportional to the voltage across it.', 'Power supply, resistor, ammeter, voltmeter, rheostat', 'Connect the circuit. Set a voltage. Record the current. Repeat for several voltages', ['V = IR'], 'Easy', 25, { V: ['V', 0.1, 30] }, { I: ['A', 0.001, 10] }),
  'meter-bridge': def('Meter Bridge', 'Find an unknown resistance with a meter bridge', 'A balanced Wheatstone bridge gives the ratio of resistances from the null point.', 'Meter bridge, resistance box, galvanometer, cell, jockey', 'Connect the known and unknown resistors. Find the null point. Record the length. Repeat with other resistances', ['R/X = l/(100-l)'], 'Medium', 35, { R: ['ohm', 0.1, 1000] }, { l: ['cm', 1, 99], G: ['div', -30, 30] }),
  'simple-pendulum': def('Simple Pendulum', 'Determine g', 'For small swings, the period depends on length and gravity.', 'Bob, string, stand, stopwatch, metre scale', 'Set the length. Displace the bob slightly. Time 20 oscillations. Record the period', ['T = 2π√(L/g)', 'g = 4π²L/T²'], 'Easy', 30, { L: ['m', 0.1, 2] }, { T: ['s', 0.5, 4] }),
  'newtons-rings': def('Newton’s Rings', 'Find the wavelength of light', 'Interference in the air film between a lens and a flat plate forms circular fringes.', 'Plano-convex lens, glass plate, sodium lamp, travelling microscope', 'Focus the rings. Measure the diameter of a dark ring. Record its order. Repeat for other rings', ['Dₙ² = 4nλR'], 'Hard', 45, { n: ['order', 1, 30], R: ['m', 0.1, 5] }, { D: ['mm', 0.1, 20] }),
  'spectrometer-prism': def('Spectrometer and Prism', 'Find the refractive index of a prism', 'A ray deviates least when it passes symmetrically through a prism.', 'Spectrometer, prism, sodium lamp, spirit level', 'Level the spectrometer. Measure the prism angle. Locate minimum deviation. Record the angle', ['μ = sin((A + Dm)/2) / sin(A/2)'], 'Hard', 45, { A: ['deg', 30, 90] }, { Dm: ['deg', 10, 70] })
};
export const view = (id: string) => {
  const e = EXPERIMENTS[id];
  const { name, aim, theory, apparatus, procedure, formulas, difficulty, minutes, parameters, measured } = e;
  return { id, name, description: aim, aim, theory, apparatus, procedure, formulas, learningObjectives: [`Apply ${formulas[0]}`, 'Record and analyse measurements'], difficulty, estimatedMinutes: minutes, simulationConfig: { parameters, measured, minReadings: 3 } };
};

export type Rule = { x: string; y: string; yPower?: number; reference?: number; balance?: { key: string; max: number }; minimum?: string };
export const RULES: Record<string, Rule> = {
  'ohms-law': { x: 'I', y: 'V' },
  'meter-bridge': { x: 'R', y: 'l', balance: { key: 'G', max: 1 } },
  'simple-pendulum': { x: 'L', y: 'T', yPower: 2, reference: 9.81 },
  'newtons-rings': { x: 'n', y: 'D', yPower: 2, reference: 589.3 },
  'spectrometer-prism': { x: 'number', y: 'Dm', minimum: 'Dm' }
};
EXPERIMENTS['spectrometer-prism'].optional = { i: ['deg', 0, 90], delta: ['deg', 0, 90] };
