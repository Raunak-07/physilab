import { EXPERIMENTS, RULES } from '../../config/experiments.ts';
import type { Layers } from '../../integrations/index.ts';
import { fail, HttpError } from '../../utils/errors.js';
import type { Actor, DataAccess, Notifier } from '../interfaces/index.ts';
import type { Rules } from '../business-rules/index.ts';

export const external = <T>(p: Promise<T>) => p.catch(() => { throw new HttpError(503, 'Calculation or assessment service is unavailable'); });

export function sessionManager(data: DataAccess, rules: Rules, layers: Layers, notifier: Notifier) {
  const readings = (sessionId: string) => data.reading.bySession(sessionId);
  const touch = (id: string, extra = {}) => data.experimentSession.change({ id }, { ...extra, lastActivityAt: new Date() });
  const create = (studentId: string, experimentId: string, parameters: object) =>
    data.experimentSession.add({ studentId, experimentId, parameters, status: 'IN_PROGRESS', startedAt: new Date(), lastActivityAt: new Date(), completedAt: null });

  async function describe(s: any) {
    const list = await readings(s.id), min = RULES[s.experimentId].minimum;
    return { ...s, readings: list, ...(min && list.length && { minimumDeviation: Math.min(...list.map(r => r.measured[min])) }),
      calculationStatus: (await data.calculation.current(s.id)) ? 'CALCULATED' : 'PENDING',
      assessmentStatus: (await data.assessment.one({ sessionId: s.id })) ? 'ASSESSED' : 'NOT_SUBMITTED' };
  }
  async function compute(s: any) {
    const list = await readings(s.id);
    if (!list.length) fail(409, 'No readings to calculate');
    const results = await external(Promise.all(list.map(r => layers.calculate(s.experimentId, pick(s.experimentId, r)))));
    if (results.some(r => !Number.isFinite(r.value))) fail(422, 'These readings cannot be calculated');
    const mean = results.reduce((a, r) => a + r.value, 0) / results.length, reference = RULES[s.experimentId].reference;
    const output = { results, mean, unit: results[0].unit, quantity: results[0].quantity,
      comparison: reference ? { theoretical: reference, experimental: mean, percentError: Math.abs(mean - reference) / reference * 100 } : null };
    await data.calculation.add({ sessionId: s.id, output, stale: false, createdAt: new Date() });
    return output;
  }
  // The galvanometer value proves balance and is not an input to the formula.
  const pick = (experimentId: string, r: any) => {
    const inputs = { ...r.parameters, ...r.measured }, b = RULES[experimentId].balance;
    if (b) delete inputs[b.key];
    for (const k of Object.keys(EXPERIMENTS[experimentId].optional ?? {})) delete inputs[k];
    return inputs;
  };
  const move = async (u: Actor, id: string, from: string, status: string) => {
    await rules.owned(u, id, from);
    await touch(id, { status });
    return describe(await rules.owned(u, id));
  };

  return {
    compute, readingsFor: readings,
    async start(u: Actor, b: any) {
      await rules.available(b.experimentId);
      rules.parameters(b.experimentId, b.parameters);
      return create(u.id, b.experimentId, b.parameters);
    },
    sessions: async (u: Actor) => data.experimentSession.list(await rules.visible(u)),
    session: async (u: Actor, id: string) => describe(await rules.access('experimentSession', u, id)),
    pause: (u: Actor, id: string) => move(u, id, 'IN_PROGRESS', 'PAUSED'),
    resume: (u: Actor, id: string) => move(u, id, 'PAUSED', 'IN_PROGRESS'),
    async reset(u: Actor, id: string) {
      const s = await rules.owned(u, id, 'IN_PROGRESS', 'PAUSED');
      await rules.available(s.experimentId);
      // The old attempt and its readings are kept as history.
      return data.transaction(async tx => {
        if (!await tx.experimentSession.change({ id, status: s.status }, { status: 'RESET', lastActivityAt: new Date() })) fail(409, 'Session changed. Try again.');
        return tx.experimentSession.add({ studentId: u.id, experimentId: s.experimentId, parameters: s.parameters, status: 'IN_PROGRESS', startedAt: new Date(), lastActivityAt: new Date(), completedAt: null });
      });
    },
    async update(u: Actor, id: string, b: any) {
      const s = await rules.owned(u, id, 'IN_PROGRESS', 'PAUSED');
      rules.parameters(s.experimentId, b.parameters);
      await touch(id, { parameters: b.parameters });
      return describe(await rules.owned(u, id));
    },
    async addReading(u: Actor, id: string, b: any) {
      const s = await rules.owned(u, id, 'IN_PROGRESS'), e = EXPERIMENTS[s.experimentId];
      rules.measurement(s.experimentId, 'parameters', b.parameters);
      rules.measurement(s.experimentId, 'measured', b.measured);
      rules.balance(s.experimentId, b.measured);
      const units = Object.fromEntries(Object.entries({ ...e.parameters, ...e.measured, ...e.optional }).map(([k, r]) => [k, r[0]]));
      try {
        return await data.transaction(async tx => {
          const number = await tx.reading.nextNumber(id);
          await tx.calculation.invalidate(id);
          if (number > 100) fail(409, 'Reading limit reached');
          await tx.experimentSession.change({ id }, { lastActivityAt: new Date() });
          return tx.reading.add({ sessionId: id, studentId: u.id, experimentId: s.experimentId, number, ...b, units, createdAt: new Date() });
        });
      } catch (err: any) { if (err.code === 'P2002') fail(409, 'Reading was saved at the same time. Try again.'); throw err; }
    },
    // Passing null deletes. The earlier version is always archived first.
    async amendReading(u: Actor, id: string, readingId: string, b: any) {
      const s = await rules.owned(u, id, 'IN_PROGRESS', 'PAUSED');
      if (b) {
        rules.measurement(s.experimentId, 'parameters', b.parameters);
        rules.measurement(s.experimentId, 'measured', b.measured);
        rules.balance(s.experimentId, b.measured);
      }
      return data.transaction(async tx => {
        const old = await tx.reading.one({ id: readingId, sessionId: id }) ?? fail(404, 'Reading not found');
        await tx.readingRevision.add({ readingId, sessionId: id, userId: u.id, action: b ? 'UPDATE' : 'DELETE', previous: { number: old.number, parameters: old.parameters, measured: old.measured }, createdAt: new Date() });
        if (b) await tx.reading.change({ id: readingId }, b); else await tx.reading.remove({ id: readingId });
        await tx.calculation.invalidate(id);
        await tx.experimentSession.change({ id }, { lastActivityAt: new Date() });
        return b ? tx.reading.one({ id: readingId }) : { id: readingId };
      });
    },
    async saveGraph(u: Actor, id: string, b: any) { await rules.owned(u, id); return data.graph.save(id, u.id, b); },
    savedGraph: async (u: Actor, id: string) => { await rules.access('experimentSession', u, id); return await data.graph.bySession(id) ?? fail(404, 'No saved graph'); },
    calculations: async (u: Actor, id: string) => { await rules.access('experimentSession', u, id); return data.calculation.history(id); },
    readings: async (u: Actor, id: string) => { await rules.access('experimentSession', u, id); return readings(id); },
    async complete(u: Actor, id: string) {
      await rules.owned(u, id, 'IN_PROGRESS');
      const min = await rules.minReadings();
      if ((await readings(id)).length < min) fail(409, `Save at least ${min} readings first`);
      if (!await data.experimentSession.change({ id, status: 'IN_PROGRESS' }, { status: 'COMPLETED', completedAt: new Date(), lastActivityAt: new Date() })) fail(409, 'Session changed. Try again.');
      await notifier.notify(u.id, 'EXPERIMENT_COMPLETED', 'Your experiment is complete.');
      return describe(await rules.owned(u, id));
    },
    async calculateSession(u: Actor, id: string) {
      const out = await compute(await rules.owned(u, id, 'IN_PROGRESS', 'PAUSED', 'COMPLETED'));
      await touch(id);
      return out;
    },
    async graph(u: Actor, id: string) {
      const s = await rules.access('experimentSession', u, id), { x, y, yPower = 1 } = RULES[s.experimentId];
      const value = (r: any, k: string) => k === 'number' ? r.number : { ...r.parameters, ...r.measured }[k];
      return { x, y: yPower === 1 ? y : `${y}^${yPower}`, points: (await readings(id)).map(r => ({ x: value(r, x), y: value(r, y) ** yPower })) };
    }
  };
}
export type Sessions = ReturnType<typeof sessionManager>;
