import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fakeDb } from './fake-db.js';
// The in-memory database accepts any table, so check each one really is in the Prisma schema.
test('every table used in tests exists in the schema', () => {
  const schema = readFileSync(new URL('../prisma/schema.prisma', import.meta.url), 'utf8');
  for (const name of Object.keys(fakeDb()).filter(k => !k.startsWith('$')))
    assert.match(schema, new RegExp(`^model ${name[0].toUpperCase()}${name.slice(1)} \\{`, 'm'), name);
});
