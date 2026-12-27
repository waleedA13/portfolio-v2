import assert from 'node:assert/strict';
import test from 'node:test';
import { homeOrder, projects } from '../src/data/projects.ts';

test('the home page shows every project once', () => {
  assert.deepEqual([...homeOrder].sort(), projects.map((project) => project.slug).sort());
});
