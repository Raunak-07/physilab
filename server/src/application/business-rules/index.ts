import { EXPERIMENTS, RULES } from '../../config/experiments.ts';
import { fail } from '../../utils/errors.js';
import type { Actor, DataAccess } from '../interfaces/index.ts';
type V = Record<string, number>;

export function createRules(data: DataAccess) {
  const scope = async (u: Actor): Promise<string[] | null> => u.permissions.includes('users:read') ? null :
    u.role === 'FACULTY' ? (await data.facultyStudent.list({ facultyId: u.id })).map(a => a.studentId) : [u.id];
  const visible = async (u: Actor) => { const ids = await scope(u); return ids ? { studentId: { in: ids } } : {}; };
  return {
    scope, visible,
    access: async (table: 'experimentSession' | 'assessment', u: Actor, id: string) => await data[table].one({ id, ...await visible(u) }) ?? fail(404, 'Record not found'),
    async owned(u: Actor, id: string, ...allowed: string[]) {
      const s = await data.experimentSession.one({ id, studentId: u.id }) ?? fail(404, 'Session not found');
      if (allowed.length && !allowed.includes(s.status)) fail(409, `This action is not allowed while the session is ${s.status.toLowerCase().replace('_', ' ')}`);
      return s;
    },
    async available(experimentId: string) {
      if ((await data.experimentSetting.one({ id: experimentId }))?.enabled === false) fail(409, 'This experiment is currently unavailable');
    },
    minReadings: async () => Number((await data.setting.one({ id: 'minReadings' }))?.value ?? 3),
    parameters(experimentId: string, v: V) {
      const spec = EXPERIMENTS[experimentId].parameters;
      for (const [k, x] of Object.entries(v)) if (!spec[k] || !(x >= spec[k][1] && x <= spec[k][2])) fail(422, `Invalid parameter ${k}`);
    },
    measurement(experimentId: string, kind: 'parameters' | 'measured', v: V) {
      const spec = EXPERIMENTS[experimentId][kind], keys = Object.keys(spec);
      const extra = (kind === 'measured' && EXPERIMENTS[experimentId].optional) || {};
      const given = Object.keys(v).filter(k => k in extra);
      if (given.length && (given.length !== Object.keys(extra).length || given.some(k => !(v[k] >= extra[k][1] && v[k] <= extra[k][2])))) fail(422, 'Give both incidence i and deviation delta, within range');
      if (Object.keys(v).length - given.length !== keys.length || keys.some(k => !(v[k] >= spec[k][1] && v[k] <= spec[k][2])))
        fail(422, `Expected ${keys.map(k => `${k} from ${spec[k][1]} to ${spec[k][2]} ${spec[k][0]}`).join(', ')}`);
    },
    balance(experimentId: string, measured: V) {
      const b = RULES[experimentId].balance;
      if (b && Math.abs(measured[b.key]) > b.max) fail(422, 'Not balanced: move the jockey until the galvanometer reads zero');
    }
  };
}
export type Rules = ReturnType<typeof createRules>;
