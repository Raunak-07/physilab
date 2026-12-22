import test from 'node:test';
import assert from 'node:assert/strict';
import { createApi } from '../src/app.ts';
import { localLayers } from '../src/integrations/index.ts';
import { seed } from '../src/services/seed.js';
import { fakeDb } from './fake-db.js';

test('student workflow and access control', async () => {
  const db: any = fakeDb(), mails: any[] = [], origin = 'http://app.test';
  await seed(db, { ADMIN_EMAIL: 'admin@x.io', ADMIN_PASSWORD: 'Passw0rdLong' });
  const server = createApi({ db, origin, layers: localLayers, mail: async (...m: any[]) => mails.push(m) }).listen(0);
  const base = `http://localhost:${(server.address() as any).port}/api`;
  const client = () => {
    let cookie = '';
    return async (method: string, path: string, body?: unknown) => {
      const res = await fetch(base + path, { method, body: body ? JSON.stringify(body) : undefined, headers: { origin, 'x-requested-with': 'physlab', 'content-type': 'application/json', cookie } });
      const set = res.headers.getSetCookie(); if (set.length) cookie = set.map(c => c.split(';')[0]).join('; ');
      const text = await res.text();
      return { status: res.status, data: res.headers.get('content-type')?.includes('json') ? JSON.parse(text).data : text };
    };
  };
  const login = async (email: string) => {
    const c = client(), password = 'Passw0rdLong';
    await c('POST', '/auth/register', { fullName: 'Test User', email, password, confirmPassword: password, role: 'STUDENT', memberId: 'ID1', institution: 'Inst', department: 'Phys' });
    await c('POST', '/auth/verify-email', { token: mails.at(-1)[2].split('#token=')[1] });
    assert.equal((await c('POST', '/auth/login', { email, password })).status, 200);
    return c;
  };
  try {
    const a = await login('a@x.io'), b = await login('b@x.io');
    assert.equal((await a('GET', '/experiments')).data.length, 5);
    assert.ok((await a('GET', '/experiments/ohms-law/theory')).data.theory);
    const id = (await a('POST', '/sessions', { experimentId: 'ohms-law' })).data.id;
    assert.equal((await b('GET', `/sessions/${id}`)).status, 404);
    assert.equal((await a('POST', `/sessions/${id}/readings`, { parameters: { V: 999 }, measured: { I: 1 } })).status, 422);
    assert.equal((await a('POST', `/sessions/${id}/complete`)).status, 409);
    await a('POST', `/sessions/${id}/pause`);
    assert.equal((await a('POST', `/sessions/${id}/readings`, { parameters: { V: 2 }, measured: { I: 1 } })).status, 409);
    await a('POST', `/sessions/${id}/resume`);
    for (const V of [2, 4, 6]) assert.equal((await a('POST', `/sessions/${id}/readings`, { parameters: { V }, measured: { I: V / 10 } })).status, 201);
    assert.equal((await a('POST', `/sessions/${id}/complete`)).status, 200);
    const done = await a('POST', '/assessment/evaluate', { sessionId: id, answer: 10 });
    assert.equal(done.data.marks, 18);
    assert.equal((await a('POST', '/assessment/evaluate', { sessionId: id, answer: 10 })).status, 409);
    assert.equal((await a('POST', `/sessions/${id}/calculate`)).data.mean, 10);
    assert.equal((await a('GET', `/sessions/${id}/graph`)).data.points.length, 3);
    assert.equal((await a('GET', '/notifications')).data.length, 2);

    const bridge = (await a('POST', '/sessions', { experimentId: 'meter-bridge' })).data.id;
    assert.equal((await a('POST', `/sessions/${bridge}/readings`, { parameters: { R: 10 }, measured: { l: 50, G: 9 } })).status, 422);
    assert.equal((await a('POST', `/sessions/${bridge}/reset`)).data.status, 'IN_PROGRESS');
    assert.equal((await a('GET', `/sessions/${bridge}`)).data.status, 'RESET');

    const work = (await a('POST', '/sessions', { experimentId: 'ohms-law' })).data.id, path = `/sessions/${work}/readings`;
    const first = (await a('POST', path, { parameters: { V: 2 }, measured: { I: 0.2 } })).data.id;
    await a('POST', path, { parameters: { V: 4 }, measured: { I: 0.4 } });
    await a('POST', `/sessions/${work}/calculate`);
    assert.equal((await b('DELETE', `${path}/${first}`)).status, 404);
    assert.equal((await a('PATCH', `${path}/${first}`, { parameters: { V: 3 }, measured: { I: 0.3 } })).data.parameters.V, 3);
    assert.equal((await a('GET', `/sessions/${work}`)).data.calculationStatus, 'PENDING');
    assert.equal((await a('DELETE', `${path}/${first}`)).status, 200);
    assert.equal((await a('POST', path, { parameters: { V: 6 }, measured: { I: 0.6 } })).data.number, 3);
    await a('PUT', `/sessions/${work}/graph-config`, { config: { title: 't', x: 'I', y: 'V' }, points: [] });
    assert.equal((await a('GET', `/sessions/${work}/graph-config`)).data.config.title, 't');

    const prism = (await a('POST', '/sessions', { experimentId: 'spectrometer-prism' })).data.id;
    assert.equal((await a('POST', `/sessions/${prism}/readings`, { parameters: { A: 60 }, measured: { Dm: 38, i: 45, delta: 40 } })).status, 201);
    assert.ok((await a('POST', `/sessions/${prism}/calculate`)).data.mean > 1.4);

    const admin = client();
    await admin('POST', '/auth/login', { email: 'admin@x.io', password: 'Passw0rdLong' });
    await admin('PUT', '/admin/experiments/ohms-law', { enabled: false });
    assert.equal((await a('POST', '/sessions', { experimentId: 'ohms-law' })).status, 409);

    const f = await login('f@x.io'), users = (await admin('GET', '/users')).data, uid = (e: string) => users.find((u: any) => u.email === e).id;
    await admin('PATCH', `/users/${uid('f@x.io')}/role`, { role: 'FACULTY' });
    await f('POST', '/auth/login', { email: 'f@x.io', password: 'Passw0rdLong' });
    assert.equal((await f('GET', `/results/${done.data.id}`)).status, 404);
    await admin('PUT', `/users/${uid('a@x.io')}/faculty`, { facultyId: uid('f@x.io') });
    assert.equal((await f('POST', `/assessment/${done.data.id}/review`, { comment: 'Good work' })).status, 201);
    assert.equal((await f('GET', '/faculty/analytics')).data.totalStudents, 1);
    assert.equal((await a('GET', '/results/summary')).data.count, 1);
    assert.equal((await b('GET', `/results/${done.data.id}`)).status, 404);
    assert.match((await a('GET', `/results/${done.data.id}/report`)).data as string, /18\/20/);
    assert.equal((await a('GET', '/faculty/analytics')).status, 403);
    assert.ok(Object.keys(JSON.parse((await (await fetch(base + '/openapi.json')).text())).paths).length > 30);
  } finally { server.close(); }
});
