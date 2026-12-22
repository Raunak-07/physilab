import { analyticsRouter } from '../reporting/api/routes.ts';
import { assignedStudents } from '../reporting/services/data.ts';
import { z } from 'zod';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { permit, validate } from '../middleware/index.js';
import * as v from '../validators/records.ts';
import * as auth from '../validators/index.js';
import { createApplication } from '../application/index.ts';
import { createDataAccess } from '../data-access/index.ts';
import { createNotifier } from '../integrations/notifier.ts';
import type { Layers } from '../integrations/index.ts';

const STUDENT = ['experiments:perform'], STAFF = ['students:read:assigned', 'users:read'], READ = ['results:read:own', ...STAFF];

export const extend = (layers: Layers, mail: any) => ({ r, h, signed, repo, users }: any) => {
  const data = createDataAccess(repo.db);
  const s = createApplication(data, repo, layers, createNotifier(data, mail));
  analyticsRouter(assignedStudents, r, signed);
  const paths: any = {};
  const doc = (method: string, path: string, schema?: z.ZodTypeAny, secured = true, status = 200) => {
    const key = '/api' + path.replace(/:(\w+)/g, '{$1}');
    const body = schema && zodToJsonSchema(schema, { $refStrategy: 'none' });
    (paths[key] ??= {})[method] = {
      summary: `${method.toUpperCase()} ${path}`, ...(secured && { security: [{ cookie: [] }] }),
      parameters: [...path.matchAll(/:(\w+)/g)].map(m => ({ name: m[1], in: 'path', required: true, schema: { type: 'string' } })),
      ...(body && { requestBody: { content: { 'application/json': { schema: body } } } }),
      responses: { [status]: { description: 'Success', content: { 'application/json': { example: { success: true, message: 'OK', data: {} } } } }, default: { description: 'Error', content: { 'application/json': { example: { success: false, message: 'Forbidden', errors: [] } } } } }
    };
  };
  const add = (method: 'get' | 'post' | 'patch' | 'put' | 'delete', path: string, perms: string[] | null, fn: (q: any) => unknown, schema?: z.ZodTypeAny, status = 200) => {
    doc(method, path, schema, true, status);
    r[method](path, signed, ...(perms ? [permit(...perms)] : []), ...(schema ? [validate(schema)] : []), h(async (q: any, res: any) => res.status(status).json(await fn(q))));
  };

  add('get', '/experiments', null, () => s.experiments());
  add('get', '/experiments/:id', null, q => s.experiment(q.params.id));
  for (const part of ['theory', 'procedure', 'formulas'] as const)
    add('get', `/experiments/:id/${part}`, null, async q => ({ [part]: (await s.experiment(q.params.id))[part] }));
  add('post', '/sessions', STUDENT, q => s.start(q.user, q.body), v.start, 201);
  add('get', '/sessions', READ, q => s.sessions(q.user));
  add('get', '/sessions/:id', READ, q => s.session(q.user, q.params.id));
  add('patch', '/sessions/:id', STUDENT, q => s.update(q.user, q.params.id, q.body), v.update);
  add('post', '/sessions/:id/readings', STUDENT, q => s.addReading(q.user, q.params.id, q.body), v.reading, 201);
  add('get', '/sessions/:id/readings', READ, q => s.readings(q.user, q.params.id));
  add('post', '/sessions/:id/complete', STUDENT, q => s.complete(q.user, q.params.id));
  for (const act of ['pause', 'resume', 'reset'] as const) add('post', `/sessions/:id/${act}`, STUDENT, q => s[act](q.user, q.params.id));
  add('post', '/sessions/:id/calculate', STUDENT, q => s.calculateSession(q.user, q.params.id));
  add('get', '/sessions/:id/graph', READ, q => s.graph(q.user, q.params.id));
  add('post', '/assessment/:id/review', ['submissions:review'], q => s.review(q.user, q.params.id, q.body), v.review, 201);
  add('get', '/notifications', null, q => s.notifications(q.user));
  add('put', '/admin/experiments/:id', ['users:manage'], q => s.setAvailability(q.params.id, q.body), v.toggle);
  add('get', '/admin/institutions', ['users:manage'], () => s.institutions());
  add('post', '/admin/institutions', ['users:manage'], q => s.addInstitution(q.body), v.institution, 201);
  add('patch', '/admin/institutions/:id', ['users:manage'], q => s.setInstitution(q.params.id, q.body), v.toggle);
  add('put', '/admin/config', ['users:manage'], q => s.configure(q.body), v.config);
  add('patch', '/experiments/:id', ['users:manage'], q => s.editExperiment(q.params.id, q.body), v.experimentText);
  add('patch', '/sessions/:id/readings/:readingId', STUDENT, q => s.amendReading(q.user, q.params.id, q.params.readingId, q.body), v.reading);
  add('delete', '/sessions/:id/readings/:readingId', STUDENT, q => s.amendReading(q.user, q.params.id, q.params.readingId, null));
  add('get', '/sessions/:id/calculations', READ, q => s.calculations(q.user, q.params.id));
  add('put', '/sessions/:id/graph-config', STUDENT, q => s.saveGraph(q.user, q.params.id, q.body), v.graph);
  add('get', '/sessions/:id/graph-config', READ, q => s.savedGraph(q.user, q.params.id));
  add('post', '/calculations', null, q => s.calculate(q.body), v.calculate);
  add('post', '/assessment/evaluate', STUDENT, q => s.evaluate(q.user, q.body), v.evaluate, 201);
  add('get', '/assessment/history', READ, q => s.results(q.user));
  add('get', '/assessment/:id', READ, q => s.result(q.user, q.params.id));
  add('get', '/assessment/:id/feedback', READ, async q => ({ feedback: (await s.result(q.user, q.params.id)).feedback }));
  add('get', '/results', READ, q => s.results(q.user));
  add('get', '/results/summary', READ, q => s.summary(q.user));
  add('get', '/results/:id', READ, q => s.result(q.user, q.params.id));
  doc('get', '/results/:id/report');
  r.get('/results/:id/report', signed, permit(...READ), h(async (q: any, res: any) => {
    const a = await s.result(q.user, q.params.id);
    const cell = (x: unknown) => `"${String(x).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
    const rows = Object.entries({ student: a.student.fullName, id: a.student.memberId, experiment: a.experimentName, marks: `${a.marks}/${a.totalMarks}`, accuracy: a.accuracy, readingAccuracy: a.readingAccuracy, calculationAccuracy: a.calculationAccuracy, graph: a.graphEvaluation, status: a.completionStatus, submitted: new Date(a.submittedAt).toISOString(), feedback: a.feedback.join(' ') });
    res.attachment('result.csv').send(rows.map(x => x.map(cell).join(',')).join('\n'));
  }));
  add('get', '/faculty/analytics', STAFF, q => s.analytics(q.user));
  add('get', '/faculty/students', STAFF, q => s.students(q.user));
  add('get', '/faculty/students/:id', STAFF, q => s.student(q.user, q.params.id));
  add('get', '/faculty/students/:id/results', STAFF, async q => { await s.student(q.user, q.params.id); return s.results(q.user, { studentId: q.params.id }); });
  add('get', '/faculty/experiments', STAFF, q => s.experimentStats(q.user));
  add('get', '/faculty/submissions', STAFF, q => s.results(q.user));
  add('patch', '/users/:id', null, async q => {
    const admin = q.user.permissions.includes('users:manage');
    if (!admin && (q.user.id !== q.params.id || q.body.institution || q.body.memberId)) throw Object.assign(new Error('Forbidden'), { status: 403 });
    await users.get(q.user, q.params.id);
    return repo.publicUser(await data.user.updateProfile(q.params.id, q.body));
  }, v.profile);
  add('delete', '/users/:id', ['users:manage'], async q => { const u = await users.setStatus(q.user, q.params.id, { status: 'DEACTIVATED' }); await repo.audit('USER_DEACTIVATED', q.params.id, q.ip); return u; });

  for (const [name, schema] of Object.entries({ register: auth.register, login: auth.login, 'forgot-password': auth.emailOnly, 'resend-verification': auth.emailOnly, 'reset-password': auth.reset, 'verify-email': auth.tokenOnly, refresh: undefined })) doc('post', '/auth/' + name, schema, false, name === 'register' ? 202 : 200);
  for (const name of ['logout', 'logout-all', 'change-password']) doc('post', '/auth/' + name, name === 'change-password' ? auth.change : undefined);
  doc('get', '/auth/me'); doc('get', '/users'); doc('get', '/users/:id'); doc('get', '/admin/audit');
  doc('post', '/users', auth.createUser, true, 201); doc('patch', '/users/:id/role', auth.role); doc('patch', '/users/:id/status', auth.status);
  doc('put', '/users/:id/faculty', auth.assign, true, 204); doc('put', '/roles/:name/permissions', auth.permissions, true, 204);
  r.get('/openapi.json', (_q: any, res: any) => res.type('json').send(JSON.stringify({ openapi: '3.0.3', info: { title: 'PhysLab API', version: '1.0.0' }, components: { securitySchemes: { cookie: { type: 'apiKey', in: 'cookie', name: 'access' } } }, paths })));
};
