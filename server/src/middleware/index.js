import rateLimit from 'express-rate-limit';
import { sha } from '../utils/crypto.js';
import { fail, HttpError } from '../utils/errors.js';

export const authenticate = repo => async (req, _res, next) => {
  const t = req.cookies.access;
  const s = t && await repo.db.session.findFirst({ where: { tokenHash: sha(t), expiresAt: { gt: new Date() } } });
  const u = s && await repo.userById(s.userId);
  if (!u || u.accountStatus !== 'ACTIVE') return next(new HttpError(401, 'Sign in required'));
  Object.assign(req, { account: u, sessionId: s.id, user: await repo.publicUser(u) });
  next();
};
export const permit = (...any) => (req, _res, next) =>
  next(any.some(p => req.user.permissions.includes(p)) ? undefined : new HttpError(403, 'Forbidden'));
export const validate = schema => (req, _res, next) => {
  const r = schema.safeParse(req.body);
  if (!r.success) return next(Object.assign(new HttpError(422, r.error.issues[0].message), { errors: r.error.issues.map(i => ({ field: i.path.join('.'), message: i.message })) }));
  req.body = r.data; next();
};
export const csrf = origin => (req, _res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('origin') !== origin || req.get('x-requested-with') !== 'physlab') fail(403, 'Request blocked');
  next();
};
export const limiter = limit => rateLimit({ windowMs: 15 * 60_000, limit, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many attempts. Try again later.' } });
export const envelope = (_q, res, next) => {
  const json = res.json.bind(res);
  res.json = body => {
    if (res.statusCode >= 400) return json({ success: false, message: body?.error ?? 'Request failed', errors: body?.errors ?? [] });
    const only = body && Object.keys(body).join() === 'message';
    return json({ success: true, message: only ? body.message : 'OK', data: only ? null : body });
  };
  next();
};
export const errors = (e, _req, res, _next) => {
  const status = e.status ?? 500;
  if (status === 500) console.error(e);
  res.status(status).json({ error: status === 500 ? 'Something went wrong' : e.message, errors: e.errors });
};
