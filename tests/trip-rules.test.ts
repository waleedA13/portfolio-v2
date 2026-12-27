import assert from 'node:assert/strict';
import test from 'node:test';
import { dropReason, pickTrip, sampleFlights, sampleHotels } from '../src/features/trip-preview/trip-rules.ts';

const pick = (buffer: number) => {
  const best = pickTrip(sampleFlights, sampleHotels, buffer);
  return best && [best.flight.name, best.hotel.name, best.total];
};

test('drops hotels by rating and location', () => {
  assert.equal(dropReason(sampleHotels[0]), null);
  assert.equal(dropReason(sampleHotels[2]), 'rated 3.4');
  assert.equal(dropReason(sampleHotels[3]), 'location 3.8');
});

test('picks the cheapest pair whose check-in is open on arrival', () => {
  assert.deepEqual(pick(0), ['Late nap', 'The Sunbeam', 317]);
  assert.deepEqual(pick(1.5), ['Early bird', 'Windowsill House', 289]);
  assert.deepEqual(pick(2), ['Midday', 'The Sunbeam', 278]);
  assert.deepEqual(pick(5.5), ['Early bird', 'The Sunbeam', 246]);
});

test('returns nothing when no pair fits', () => {
  assert.equal(pickTrip(sampleFlights, [{ ...sampleHotels[0], checkIn: 24 }], 0), null);
});
