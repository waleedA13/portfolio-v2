// The Travel Coordinator's filters and timing rule, as its write-up describes them.
export interface Flight {
  name: string;
  /** Hours after midnight. */
  lands: number;
  price: number;
}

export interface Hotel {
  name: string;
  rating: number;
  location: number;
  checkIn: number;
  price: number;
}

export const LOWEST_RATING = 3.7;
export const LOWEST_LOCATION = 4;
export const DEFAULT_BUFFER_HOURS = 2;

/** Why a hotel is dropped before timing even matters, or null if it stays. */
export function dropReason(hotel: Hotel): string | null {
  if (hotel.rating < LOWEST_RATING) return `rated ${hotel.rating}`;
  if (hotel.location < LOWEST_LOCATION) return `location ${hotel.location}`;
  return null;
}

/** The cheapest flight and hotel where check-in is open by the time you get there. */
export function pickTrip(flights: Flight[], hotels: Hotel[], bufferHours: number) {
  let best: { flight: Flight; hotel: Hotel; total: number } | null = null;
  for (const flight of flights) {
    for (const hotel of hotels) {
      if (dropReason(hotel) || hotel.checkIn > flight.lands + bufferHours) continue;
      const total = flight.price + hotel.price;
      if (!best || total < best.total) best = { flight, hotel, total };
    }
  }
  return best;
}

export const sampleFlights: Flight[] = [
  { name: 'Early bird', lands: 9.5, price: 118 },
  { name: 'Midday', lands: 13, price: 150 },
  { name: 'Late nap', lands: 17.5, price: 189 },
];

export const sampleHotels: Hotel[] = [
  { name: 'Windowsill House', rating: 4.5, location: 4.2, checkIn: 11, price: 171 },
  { name: 'The Sunbeam', rating: 4.3, location: 4.4, checkIn: 15, price: 128 },
  { name: 'Alley Cat Inn', rating: 3.4, location: 4.5, checkIn: 12, price: 62 },
  { name: 'Cardboard Suites', rating: 4.6, location: 3.8, checkIn: 14, price: 84 },
];
