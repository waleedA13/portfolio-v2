import { pickTrip, sampleFlights, sampleHotels } from './trip-rules.ts';

/** The day shown on the chart, in hours. */
export const DAY = { from: 8, to: 24 };

export const share = (hour: number) => ((Math.min(hour, DAY.to) - DAY.from) / (DAY.to - DAY.from)) * 100;

export function clockTime(hour: number): string {
  const minutes = Math.round((hour % 1) * 60);
  const twelve = Math.floor(hour) % 12 || 12;
  return `${twelve}${minutes ? `:${String(minutes).padStart(2, '0')}` : ''} ${hour >= 12 && hour < 24 ? 'pm' : 'am'}`;
}

export const hoursText = (hours: number) => `${hours} ${hours === 1 ? 'hour' : 'hours'}`;

/** Everything on the card that changes with the buffer. The server and the browser both use it. */
export function describeTrip(bufferHours: number) {
  const best = pickTrip(sampleFlights, sampleHotels, bufferHours);
  return {
    flight: best?.flight.name,
    hotel: best?.hotel.name,
    text: best
      ? `$${best.total}: land at ${clockTime(best.flight.lands)}, reach ${best.hotel.name} by ${clockTime(best.flight.lands + bufferHours)}. Check-in opens at ${clockTime(best.hotel.checkIn)}.`
      : 'No pair fits. The planner says so and suggests an earlier departure or a later check-in.',
  };
}
