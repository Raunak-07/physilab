import type { Layers } from '../integrations/index.ts';
import type { DataAccess, Notifier } from './interfaces/index.ts';
import { createRules } from './business-rules/index.ts';
import { experimentManager } from './experiment-manager/index.ts';
import { sessionManager } from './session-manager/index.ts';
import { submissionManager } from './submission-manager/index.ts';
import { resultManager } from './result-manager/index.ts';
import { facultyManager } from './faculty-manager/index.ts';
import { adminManager } from './admin-manager/index.ts';
import { EXPERIMENTS } from '../config/experiments.ts';
import { fail } from '../utils/errors.js';

export function createApplication(data: DataAccess, repo: any, layers: Layers, notifier: Notifier) {
  const rules = createRules(data), sessions = sessionManager(data, rules, layers, notifier), results = resultManager(data, rules);
  return {
    ...experimentManager(data), ...sessions, ...results, ...adminManager(data),
    ...submissionManager(data, rules, layers, notifier, sessions),
    ...facultyManager(data, rules, results, repo),
    calculate(b: any) {
      const e = EXPERIMENTS[b.experimentId], keys = Object.keys({ ...e.parameters, ...e.measured }).filter(k => k !== 'G');
      if (keys.some(k => !Number.isFinite(b.inputs[k])) || Object.keys(b.inputs).length !== keys.length) fail(422, `Expected inputs: ${keys.join(', ')}`);
      for (const [k, x] of Object.entries(b.inputs as Record<string, number>)) { const [, min, max] = { ...e.parameters, ...e.measured }[k]; if (x < min || x > max) fail(422, `Invalid ${k}`); }
      return layers.calculate(b.experimentId, b.inputs).catch(() => fail(503, 'Calculation service is unavailable'));
    }
  };
}
