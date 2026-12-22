export type Reading = { number: number; parameters: Record<string, number>; measured: Record<string, number> };
export type Graph = {
  title: string; x: string; y: string; note: string;
  point: (r: Reading, result?: number) => { x: number; y: number };
  fit?: boolean; average?: boolean; connect?: boolean; minimum?: boolean;
  derive?: (slope: number, readings: Reading[]) => string | null;
};
const show = (v: number) => Number(v.toPrecision(4)).toString();
export const GRAPHS: Record<string, Graph> = {
  'ohms-law': { title: 'Voltage against current', x: 'Current I (A)', y: 'Voltage V (V)', fit: true,
    note: 'A straight line shows that voltage is proportional to current. The slope is the resistance.',
    point: r => ({ x: r.measured.I, y: r.parameters.V }), derive: m => `Resistance from slope: ${show(m)} Ω` },
  'meter-bridge': { title: 'Unknown resistance against balance length', x: 'Balance length l (cm)', y: 'Unknown resistance X (Ω)', average: true, connect: true,
    note: 'For one unknown resistor the calculated values should stay close to their average.',
    point: (r, result) => ({ x: r.measured.l, y: result as number }) },
  'simple-pendulum': { title: 'T² against length', x: 'Length L (m)', y: 'T² (s²)', fit: true,
    note: 'A straight line shows that T² is proportional to L. The slope gives gravitational acceleration.',
    point: r => ({ x: r.parameters.L, y: r.measured.T ** 2 }), derive: m => m > 0 ? `g = 4π² / slope = ${show(4 * Math.PI ** 2 / m)} m/s²` : null },
  'newtons-rings': { title: 'Diameter squared against ring number', x: 'Ring number n', y: 'Dₙ² (m²)', fit: true,
    note: 'The slope of Dₙ² against n gives the wavelength of the light.',
    point: r => ({ x: r.parameters.n, y: (r.measured.D / 1000) ** 2 }),
    derive: (m, rs) => new Set(rs.map(r => r.parameters.R)).size === 1 ? `λ = slope / 4R = ${show(m / (4 * rs[0].parameters.R) * 1e9)} nm` : 'Use the same radius R in every reading to get λ.' },
  'spectrometer-prism': { title: 'Deviation against incidence', x: 'Angle of incidence i (°)', y: 'Angle of deviation δ (°)', minimum: true, connect: true,
    note: 'The lowest point of the curve is the minimum deviation.',
    point: r => ({ x: r.measured.i, y: r.measured.delta }) }
};
