import { EXPERIMENTS } from '../../config/experiments.ts';
import { fail } from '../../utils/errors.js';
import type { DataAccess } from '../interfaces/index.ts';
export function adminManager(data: DataAccess) {
  const upsert = async (table: 'experimentSetting' | 'setting', id: string, values: object) => {
    if (!await data[table].change({ id }, values)) await data[table].add({ id, ...values });
    return { id, ...values };
  };
  return {
    setAvailability: (id: string, b: any) => Object.hasOwn(EXPERIMENTS, id) ? upsert('experimentSetting', id, { enabled: b.enabled }) : fail(404, 'Experiment not found'),
    institutions: () => data.institution.list(),
    async addInstitution(b: any) {
      if (await data.institution.one({ name: b.name })) fail(409, 'Institution already exists');
      return data.institution.add({ name: b.name, active: true });
    },
    async setInstitution(id: string, b: any) {
      if (!await data.institution.change({ id }, { active: b.enabled })) fail(404, 'Institution not found');
      return { id, active: b.enabled };
    },
    configure: (b: any) => upsert('setting', 'minReadings', { value: String(b.minReadings) })
  };
}
