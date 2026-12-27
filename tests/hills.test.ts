import assert from 'node:assert/strict';
import test from 'node:test';
import { endingAt, heightAt, lowestSpot, Yarn, type Ending } from '../src/features/yarn-hills/hills.ts';

function roll(x: number, y: number) {
  const yarn = new Yarn({ x, y });
  while (yarn.step());
  return yarn;
}

test('yarn never ends up higher than it started, and stays on the map', () => {
  const endings: Record<Ending, number> = { lowest: 0, dip: 0, flat: 0, edge: 0 };
  for (let x = 0.05; x < 1; x += 0.05) {
    for (let y = 0.05; y < 1; y += 0.05) {
      const { at, steps } = roll(x, y);
      assert.ok(heightAt(at.x, at.y) <= heightAt(x, y), `${x}, ${y}`);
      assert.ok(at.x > 0 && at.x < 1 && at.y > 0 && at.y < 1);
      assert.ok(steps < 2399, `never settled from ${x}, ${y}`);
      endings[endingAt(at)]++;
    }
  }
  // Every message has to be possible, or the page would never need it.
  assert.ok(endings.lowest > 50 && endings.dip > 50 && endings.edge > 5, JSON.stringify(endings));
});

test('knows why the yarn stopped', () => {
  assert.equal(endingAt(lowestSpot), 'lowest');
  assert.equal(endingAt({ x: 0.5, y: 0.01 }), 'edge');
  // The top of the hill at 0.42, 0.62
  let top = { x: 0.42, y: 0.62 };
  for (let x = 0.36; x < 0.48; x += 0.002) for (let y = 0.56; y < 0.68; y += 0.002) if (heightAt(x, y) > heightAt(top.x, top.y)) top = { x, y };
  assert.equal(endingAt(top), 'flat');
});
