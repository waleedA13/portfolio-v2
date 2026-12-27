import assert from 'node:assert/strict';
import test from 'node:test';
import { jobs } from '../src/data/experience.ts';
import { assignLanes, parseSpan } from '../src/features/work-timeline/span.ts';

const month = (year: number, index: number) => year * 12 + index;
const now = new Date(2026, 11, 26);

test('dates are read the way they are written', () => {
  assert.deepEqual(parseSpan('Aug – Sep 2026', now), { start: month(2026, 7), end: month(2026, 9) });
  assert.deepEqual(parseSpan('Jan 2023 – May 2025', now), { start: month(2023, 0), end: month(2025, 5) });
  assert.deepEqual(parseSpan('Aug 2026 – now', now), { start: month(2026, 7), end: month(2027, 0) });
  assert.throws(() => parseSpan('Summer – Fall 2026', now));
});

test('every job on the page has readable dates, and overlapping jobs never share a lane', () => {
  const spans = jobs.map((job) => parseSpan(job.when, now));
  const lanes = assignLanes(spans);
  for (let a = 0; a < spans.length; a++) {
    for (let b = 0; b < a; b++) {
      const overlap = spans[a].start < spans[b].end && spans[b].start < spans[a].end;
      assert.ok(!overlap || lanes[a] !== lanes[b], `${jobs[a].when} and ${jobs[b].when}`);
    }
  }
});
