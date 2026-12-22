import test from 'node:test';
import assert from 'node:assert/strict';
import { regression, stats, validate } from './src/graph/analysis.ts';
import { GRAPHS } from './src/graph/config.ts';
test('analysis', () => {
  const r = regression([{ x: 1, y: 3 }, { x: 2, y: 5 }, { x: 3, y: 7 }])!;
  assert.deepEqual([r.slope, r.intercept, r.r], [2, 1, 1]);
  assert.equal(regression([{ x: 1, y: 1 }, { x: 1, y: 2 }]), null);
  assert.equal(validate([{ x: NaN, y: 1 }]).length, 0);
  assert.equal(stats([2, 4])!.mean, 3);
  assert.match(GRAPHS['simple-pendulum'].derive!(4 * Math.PI ** 2 / 9.81, [])!, /9\.81/);
  assert.match(GRAPHS['newtons-rings'].derive!(4 * 589e-9, [{ number: 1, parameters: { R: 1 }, measured: {} }])!, /589 nm/);
});
