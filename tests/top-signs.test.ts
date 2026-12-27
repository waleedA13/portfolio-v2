import assert from 'node:assert/strict';
import test from 'node:test';
import { createTopSigns } from '../src/scripts/top-signs.ts';

function scrollThrough(...positions: number[]) {
  const changes: string[] = [];
  let now = 0;
  const scrolled = createTopSigns((away) => changes.push(`${away ? 'away' : 'back'} at ${now}`));
  for (now of positions) scrolled(now);
  return changes;
}

test('the signs leave on the way down and come back on the way up', () => {
  assert.deepEqual(scrollThrough(0, 50, 200, 900, 890, 860, 500), ['away at 200', 'back at 860']);
});

test('a few pixels back and forth change nothing', () => {
  assert.deepEqual(scrollThrough(0, 300, 290, 300, 285, 310), ['away at 300']);
});

test('near the top the signs are always there', () => {
  assert.deepEqual(scrollThrough(0, 70, 0, 75), []);
  assert.deepEqual(scrollThrough(0, 95, 78), ['away at 95', 'back at 78']);
});

test('a page that opens halfway down starts without them', () => {
  assert.deepEqual(scrollThrough(2600), ['away at 2600']);
});
