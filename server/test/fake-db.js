import { randomUUID } from 'node:crypto';
const match = (r, w = {}) => Object.entries(w).every(([k, v]) =>
  v && typeof v === 'object' && !(v instanceof Date) ? ('gt' in v ? r[k] > v.gt : 'in' in v ? v.in.includes(r[k]) : r[k] !== v.not) : r[k] === v);
function table(intId) {
  let rows = [], n = 0;
  const apply = (r, d) => { for (const [k, v] of Object.entries(d)) r[k] = v?.increment ? r[k] + v.increment : v; return { ...r }; };
  const t = {
    findFirst: async ({ where }) => { const r = rows.find(x => match(x, where)); return r ? { ...r } : null; },
    findMany: async ({ where, orderBy, skip = 0, take } = {}) => {
      const out = rows.filter(x => match(x, where)).map(x => ({ ...x }));
      const [k, dir] = Object.entries(orderBy ?? {})[0] ?? [];
      if (k) out.sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * (dir === 'desc' ? -1 : 1));
      return out.slice(skip, take ? skip + take : undefined);
    },
    groupBy: async ({ by, where, _avg }) => {
      const groups = new Map();
      for (const r of rows.filter(x => match(x, where))) { const k = by.map(f => r[f]).join('|'); groups.set(k, [...(groups.get(k) ?? []), r]); }
      return [...groups.values()].map(g => ({ ...Object.fromEntries(by.map(f => [f, g[0][f]])), _count: { _all: g.length }, _avg: Object.fromEntries(Object.keys(_avg ?? {}).map(f => [f, g.reduce((s, r) => s + r[f], 0) / g.length])) }));
    },
    create: async ({ data }) => { const r = { id: intId ? ++n : randomUUID(), usedAt: null, lockedUntil: null, failedLogins: 0, emailVerified: false, ...data }; rows.push(r); return { ...r }; },
    update: async ({ where, data }) => apply(rows.find(x => match(x, where)), data),
    updateMany: async ({ where, data }) => { const m = rows.filter(x => match(x, where)); m.forEach(r => apply(r, data)); return { count: m.length }; },
    deleteMany: async ({ where }) => { rows = rows.filter(x => !match(x, where)); },
    upsert: async ({ where, update, create }) => await t.findFirst({ where }) ? t.update({ where, data: update }) : t.create({ data: create })
  };
  t.findUnique = t.findFirst;
  return t;
}
export const fakeDb = () => { const db = Object.fromEntries(['role', 'permission', 'rolePermission', 'user', 'session', 'passwordResetToken', 'verificationToken', 'facultyStudent', 'auditLog', 'experiment', 'experimentSession', 'reading', 'assessment', 'calculation', 'review', 'notification', 'experimentSetting', 'institution', 'setting', 'readingRevision', 'graph'].map(k => [k, table(k === 'role' || k === 'permission')])); db.$transaction = fn => fn(db); return db; };
