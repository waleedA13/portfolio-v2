import assert from 'node:assert/strict';
import test from 'node:test';
import { createReadingPlace } from '../src/scripts/reading-place.ts';

function start() {
  const shown: string[] = [];
  const place = createReadingPlace({ top: 'home', projects: 'projects', about: 'about' }, (board) => shown.push(board));
  return { place, shown };
}

test('the board follows the part being read', () => {
  const { place, shown } = start();
  for (const id of ['top', 'projects', 'about']) place.read(id);
  assert.deepEqual(shown, ['home', 'projects', 'about']);
});

test('after a click on Resume, nothing changes until the visitor reads on from the top', () => {
  const { place, shown } = start();
  place.read('about');
  place.ask('resume');
  for (const id of ['projects', 'top']) place.read(id);
  assert.deepEqual(shown, ['about', 'resume']);
  place.read('projects');
  place.read('top');
  assert.deepEqual(shown, ['about', 'resume', 'projects', 'home']);
});

test('scrolling away on the way up goes back to following along', () => {
  const { place, shown } = start();
  place.read('about');
  place.ask('cv');
  place.read('projects');
  place.interrupt();
  assert.deepEqual(shown, ['about', 'cv', 'projects']);
});

test('at the top, an interruption changes nothing', () => {
  const { place, shown } = start();
  place.read('top');
  place.ask('cv');
  place.interrupt();
  assert.deepEqual(shown, ['home', 'cv']);
});
