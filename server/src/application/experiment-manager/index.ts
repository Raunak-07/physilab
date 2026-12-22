import { EXPERIMENTS } from '../../config/experiments.ts';
import { fail } from '../../utils/errors.js';
import type { DataAccess } from '../interfaces/index.ts';
export function experimentManager(data: DataAccess) {
  const full = async (id: string) => ({ ...await data.experiment.details(id), available: (await data.experimentSetting.one({ id }))?.enabled !== false });
  return {
    editExperiment: async (id: string, b: object) => Object.hasOwn(EXPERIMENTS, id) ? data.experiment.save(id, b) : fail(404, 'Experiment not found'),
    experiments: () => Promise.all(Object.keys(EXPERIMENTS).map(full)),
    experiment: async (id: string) => Object.hasOwn(EXPERIMENTS, id) ? full(id) : fail(404, 'Experiment not found')
  };
}
