import assert from 'node:assert/strict';
import test from 'node:test';
import { jumpSpot, stopsBetween } from '../src/features/cats/route.ts';

test('the cat touches every perch on the way, up or down', () => {
  assert.deepEqual(stopsBetween(0, 3), [1, 2, 3]);
  assert.deepEqual(stopsBetween(4, 2), [3, 2]);
  assert.deepEqual(stopsBetween(2, 2), []);
});

test('a jump starts and lands exactly on the perches and rises in between', () => {
  for (const [from, to] of [[{ x: 0, y: 100 }, { x: 80, y: 160 }], [{ x: 80, y: 160 }, { x: 0, y: 100 }]]) {
    const start = jumpSpot(from, to, 0, 20);
    const end = jumpSpot(from, to, 1, 20);
    assert.deepEqual(start, from);
    assert.ok(Math.abs(end.x - to.x) < 1e-9 && Math.abs(end.y - to.y) < 1e-9);
    assert.ok(Math.abs(jumpSpot(from, to, 0.5, 20).y - 80) < 1e-9);
  }
});
