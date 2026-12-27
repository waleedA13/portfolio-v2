import assert from 'node:assert/strict';
import test from 'node:test';
import { ground, ignoredWords, keepOnTable, TABLE_CENTER } from '../src/features/grounding-preview/regex-grounder.ts';

const target = (text: string) => {
  const found = ground(text, TABLE_CENTER);
  return found && [found.kind, Number(found.target.x.toFixed(3)), Number(found.target.y.toFixed(3))];
};

test('reads coordinates in both forms', () => {
  assert.deepEqual(target('push to (1.30, 0.85)'), ['coordinates', 1.3, 0.85]);
  assert.deepEqual(target('push to [1.30, 0.85]'), ['coordinates', 1.3, 0.85]);
  assert.deepEqual(target('x=1.30, y=0.80'), ['coordinates', 1.3, 0.8]);
});

test('measures offsets from the block', () => {
  assert.deepEqual(target('push it 5 cm to the right'), ['offset', 1.34, 0.7]);
  assert.deepEqual(target('0.1 m left'), ['offset', 1.34, 0.85]);
  assert.deepEqual(target('10 centimeters forward'), ['offset', 1.44, 0.75]);
  assert.deepEqual(target('move 3cm backwards'), ['offset', 1.31, 0.75]);
});

test('knows the corners and the center', () => {
  assert.deepEqual(target('upper-left corner'), ['region', 1.49, 0.9]);
  assert.deepEqual(target('Bottom right'), ['region', 1.19, 0.6]);
  assert.deepEqual(target('the middle'), ['region', 1.34, 0.75]);
});

test('gives up when no rule fits', () => {
  for (const text of ['push it next to the marker', 'get it out of the way', '', 'left']) assert.equal(target(text), null);
});

test('says which words it skipped', () => {
  const skipped = (text: string) => ignoredWords(text, ground(text, TABLE_CENTER)!).join(' ');
  assert.equal(skipped('push it 5 cm to the right of the marker'), 'marker');
  assert.equal(skipped('Stop right there'), 'stop there');
  for (const text of ['push it 5 cm to the right', 'push to (1.30, 0.85)', 'x=1.30, y=0.80', 'upper-left corner', 'Bottom right of the table']) assert.equal(skipped(text), '', text);
});

test('stops at the edge of the table', () => {
  assert.deepEqual(keepOnTable({ x: 9, y: -9 }), { x: 1.49, y: 0.6 });
});
