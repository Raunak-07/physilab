import express from 'express';
import helmet from 'helmet';
import cookies from 'cookie-parser';
import cors from 'cors';
import { createRepo } from './repositories/index.js';
import { createAuthService } from './services/auth.js';
import { createUserService } from './services/users.js';
import { authController } from './controllers/auth.js';
import { authenticate, permit, validate, csrf, limiter, errors, envelope } from './middleware/index.js';
import * as v from './validators/index.js';

export function createApp({ db, mail, origin, secure = false, trustProxy = 0, extend }) {
  const repo = createRepo(db), auth = createAuthService(repo, mail, origin), users = createUserService(repo, auth);
  const c = authController(auth, repo, secure), app = express(), r = express.Router();
  const h = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
  const signed = h(authenticate(repo)), manage = [signed, permit('users:manage')];
  app.set('trust proxy', trustProxy);
  app.use(helmet(), envelope, cors({ origin, credentials: true }), express.json({ limit: '10kb' }), cookies(), csrf(origin));
  app.use('/api', (_q, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

  for (const [path, schema, fn] of [['register', v.register, c.register], ['login', v.login, c.login], ['forgot-password', v.emailOnly, c.forgot],
    ['resend-verification', v.emailOnly, c.resend], ['reset-password', v.reset, c.reset], ['verify-email', v.tokenOnly, c.verify]])
    r.post('/auth/' + path, limiter(20), validate(schema), h(fn));
  r.post('/auth/refresh', limiter(100), h(c.refresh));
  r.post('/auth/logout', signed, h(c.logout));
  r.post('/auth/logout-all', signed, h(c.logoutAll));
  r.post('/auth/change-password', limiter(20), signed, validate(v.change), h(c.change));
  r.get('/auth/me', signed, c.me);

  r.get('/users', signed, permit('users:read', 'students:read:assigned'), h(async (q, s) => s.json(await users.list(q.user))));
  r.get('/users/:id', signed, h(async (q, s) => s.json(await users.get(q.user, q.params.id))));
  r.post('/users', manage, validate(v.createUser), h(async (q, s) => s.status(201).json(await users.create(q.body))));
  r.patch('/users/:id/role', manage, validate(v.role), h(async (q, s) => { s.json(await users.setRole(q.user, q.params.id, q.body)); await repo.audit('ROLE_CHANGED', q.params.id, q.ip); }));
  r.patch('/users/:id/status', manage, validate(v.status), h(async (q, s) => { s.json(await users.setStatus(q.user, q.params.id, q.body)); await repo.audit('STATUS_' + q.body.status, q.params.id, q.ip); }));
  r.put('/users/:id/faculty', manage, validate(v.assign), h(async (q, s) => { await users.assign(q.params.id, q.body); s.sendStatus(204); }));
  r.put('/roles/:name/permissions', signed, permit('roles:manage'), validate(v.permissions), h(async (q, s) => { await users.setPermissions(q.params.name, q.body); await repo.audit('PERMISSIONS_CHANGED', q.user.id, q.ip); s.sendStatus(204); }));
  r.get('/admin/audit', signed, permit('audit:read'), h(async (_q, s) => s.json(await users.audit())));

  extend?.({ r, h, signed, repo, users });
  app.get('/health', (_q, res) => res.send('ok'));
  app.use('/api', r);
  app.use((_q, res) => res.status(404).json({ error: 'Not found' }));
  app.use(errors);
  return app;
}
