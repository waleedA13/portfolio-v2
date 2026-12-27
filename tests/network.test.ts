import assert from 'node:assert/strict';
import test from 'node:test';
import { makeDataset, type DatasetName } from '../src/features/cat-classifier/datasets.ts';
import { NEURONS, Network, type Sample } from '../src/features/cat-classifier/network.ts';

const wrong = (network: Network, samples: Sample[]) =>
  samples.filter((s) => network.predict(s.x, s.y) >= 0.5 !== Boolean(s.label)).length;

function trained(name: DatasetName, seed: number, steps: number) {
  const samples = makeDataset(name);
  const network = new Network(seed);
  for (let i = 0; i < steps; i++) network.train(samples);
  return { network, samples };
}

test('learns every dataset from different starting points', () => {
  const allowed = { easy: 2, rings: 0, yarn: 2 };
  for (const name of ['easy', 'rings', 'yarn'] as const) {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const { network, samples } = trained(name, seed, 1000);
      const misses = wrong(network, samples);
      assert.ok(misses <= allowed[name], `${name}, seed ${seed}: ${misses} wrong`);
    }
  }
});

test('starts out not knowing the answer', () => {
  const samples = makeDataset('yarn');
  assert.ok(wrong(new Network(1), samples) > samples.length / 4);
});

test('a muted neuron reports zero, and muting them all leaves one answer everywhere', () => {
  const { network } = trained('rings', 1, 500);
  network.setMuted(3, true);
  network.predict(0.2, 0.4);
  assert.equal(network.activations[3], 0);
  for (let i = 0; i < NEURONS; i++) network.setMuted(i, true);
  assert.equal(network.predict(-0.9, 0.9), network.predict(0.9, -0.9));
});

test('training with no samples changes nothing', () => {
  const network = new Network(1);
  const before = network.predict(0.1, 0.1);
  network.train([]);
  assert.equal(network.predict(0.1, 0.1), before);
  assert.equal(network.steps, 0);
});

test('datasets stay inside the field and repeat exactly', () => {
  for (const name of ['easy', 'rings', 'yarn'] as const) {
    const samples = makeDataset(name);
    assert.deepEqual(samples, makeDataset(name));
    for (const { x, y } of samples) assert.ok(Math.abs(x) < 1 && Math.abs(y) < 1, `${name} ${x} ${y}`);
  }
});
