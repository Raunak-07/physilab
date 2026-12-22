import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/core.js';
import { seed } from '../src/services/seed.js';
import { fakeDb } from './fake-db.js';

test('auth flows', async () => {
  const db = fakeDb(), mails = [], origin = 'http://app.test';
  await seed(db, { ADMIN_EMAIL: 'admin@x.io', ADMIN_PASSWORD: 'Adminpass123' });
  const server = createApp({ db, origin, mail: async (...m) => mails.push(m) }).listen(0);
  const base = `http://localhost:${server.address().port}/api`;
  const client = () => {
    const jar = {};
    const call = async (method, path, body, headers = { origin, 'x-requested-with': 'physlab' }) => {
      const res = await fetch(base + path, { method, body: body && JSON.stringify(body), headers: { ...headers, 'content-type': 'application/json', cookie: Object.entries(jar).map(c => c.join('=')).join('; ') } });
      for (const c of res.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split('='); jar[k] = v; }
      return { status: res.status, body: res.status === 204 ? null : await res.json().then(j => j.success ? j.data : j) };
    };
    return Object.assign(call, { jar });
  };
  const token = () => mails.at(-1)[2].split('#token=')[1];
  const person = (email, role) => ({ fullName: 'Test User', email, password: 'Passw0rdLong', confirmPassword: 'Passw0rdLong', role, memberId: 'ID1', institution: 'Inst', department: 'Phys' });
  const s = client(), f = client(), a = client();
  try {
    assert.equal((await s('POST', '/auth/register', person('s@x.io', 'ADMIN'))).status, 422);
    assert.equal((await s('POST', '/auth/register', person('s@x.io', 'STUDENT'), {})).status, 403);
    assert.equal((await s('POST', '/auth/register', person('s@x.io', 'STUDENT'))).status, 202);
    const login = { email: 's@x.io', password: 'Passw0rdLong' };
    assert.equal((await s('POST', '/auth/login', login)).status, 403);
    const verify = token();
    assert.equal((await s('POST', '/auth/verify-email', { token: verify })).status, 200);
    assert.equal((await s('POST', '/auth/verify-email', { token: verify })).status, 400);
    assert.equal((await s('POST', '/auth/login', login)).status, 200);
    assert.equal((await s('GET', '/users')).status, 403);

    await f('POST', '/auth/register', person('f@x.io', 'FACULTY'));
    await f('POST', '/auth/verify-email', { token: token() });
    assert.equal((await f('POST', '/auth/login', { ...login, email: 'f@x.io' })).status, 403);

    assert.equal((await a('POST', '/auth/login', { email: 'admin@x.io', password: 'Adminpass123' })).status, 200);
    const all = (await a('GET', '/users')).body, id = e => all.find(u => u.email === e).id;
    await a('PATCH', `/users/${id('f@x.io')}/status`, { status: 'ACTIVE' });
    await f('POST', '/auth/login', { ...login, email: 'f@x.io' });
    assert.equal((await f('GET', '/users')).body.length, 0);
    assert.equal((await f('GET', `/users/${id('s@x.io')}`)).status, 403);
    assert.equal((await f('PATCH', `/users/${id('s@x.io')}/role`, { role: 'ADMIN' })).status, 403);
    await a('PUT', `/users/${id('s@x.io')}/faculty`, { facultyId: id('f@x.io') });
    assert.equal((await f('GET', '/users')).body.length, 1);

    const old = s.jar.refresh;
    assert.equal((await s('POST', '/auth/refresh')).status, 200);
    const next = s.jar.refresh;
    s.jar.refresh = old;
    assert.equal((await s('POST', '/auth/refresh')).status, 401);
    s.jar.refresh = next;
    assert.equal((await s('GET', '/auth/me')).status, 401);

    await s('POST', '/auth/login', login);
    await s('POST', '/auth/forgot-password', { email: 's@x.io' });
    assert.equal((await s('POST', '/auth/reset-password', { token: token(), password: 'Newpassw0rdX' })).status, 200);
    assert.equal((await s('GET', '/auth/me')).status, 401);
    for (let i = 0; i < 5; i++) await s('POST', '/auth/login', login);
    assert.equal((await s('POST', '/auth/login', { ...login, password: 'Newpassw0rdX' })).status, 401);
  } finally { server.close(); }
});
