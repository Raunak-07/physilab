export type Values = Record<string, number>;
export type Calculation = { quantity: string; value: number; unit: string };
export type Grade = { totalMarks: number; marks: number; accuracy: number; readingAccuracy: number; calculationAccuracy: number; graphEvaluation: string; correct: boolean; feedback: string[] };
export type Submission = { experimentId: string; results: Calculation[]; answer: number; graph?: { x: number; y: number }[] };
export interface Layers {
  calculate(experimentId: string, inputs: Values): Promise<Calculation>;
  grade(submission: Submission): Promise<Grade>;
}

// Temporary stand-in for Layers 05 and 06. Never used in production.
const rad = Math.PI / 180;
const FORMULAS: Record<string, [string, string, (v: Values) => number]> = {
  'ohms-law': ['R', 'ohm', v => v.V / v.I],
  'meter-bridge': ['X', 'ohm', v => v.R * (100 - v.l) / v.l],
  'simple-pendulum': ['g', 'm/s^2', v => 4 * Math.PI ** 2 * v.L / v.T ** 2],
  'newtons-rings': ['wavelength', 'nm', v => (v.D * 1e-3) ** 2 / (4 * v.n * v.R) * 1e9],
  'spectrometer-prism': ['mu', '', v => Math.sin((v.A + v.Dm) * rad / 2) / Math.sin(v.A * rad / 2)]
};
export const localLayers: Layers = {
  async calculate(id, inputs) {
    const [quantity, unit, f] = FORMULAS[id];
    return { quantity, unit, value: f(inputs) };
  },
  async grade({ results, answer, graph }) {
    const values = results.map(r => r.value).sort((a, b) => a - b);
    const median = values[Math.floor(values.length / 2)];
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const readingAccuracy = 100 * values.filter(v => Math.abs(v - median) <= 0.1 * Math.abs(median)).length / values.length;
    const correct = Math.abs(answer - mean) <= 0.02 * Math.abs(mean);
    const plotted = (graph?.length ?? 0) >= results.length;
    const marks = Math.round(readingAccuracy / 10) + (correct ? 8 : 0) + (plotted ? 2 : 0);
    const feedback = [correct ? 'Final answer is correct.' : 'Check the formula, units and your average.'];
    if (readingAccuracy < 100) feedback.push('Some readings differ widely from the rest.');
    if (!plotted) feedback.push('Submit a graph point for each reading.');
    return { totalMarks: 20, marks, accuracy: marks * 5, readingAccuracy, calculationAccuracy: correct ? 100 : 0, graphEvaluation: plotted ? 'Submitted' : 'Incomplete', correct, feedback };
  }
};
export function createLayers(env: NodeJS.ProcessEnv): Layers {
  const { CALCULATION_URL: calc, ASSESSMENT_URL: assess, NODE_ENV } = env;
  if (NODE_ENV === 'production' && !(calc && assess)) throw new Error('CALCULATION_URL and ASSESSMENT_URL are required');
  const post = async (url: string, body: unknown) => {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`Layer responded ${res.status}`);
    return res.json() as Promise<any>;
  };
  return {
    calculate: calc ? (experimentId, inputs) => post(calc, { experimentId, inputs }) : localLayers.calculate,
    grade: assess ? s => post(assess, s) : localLayers.grade
  };
}
