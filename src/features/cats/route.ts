export interface Spot {
  x: number;
  y: number;
}

/** The perches a cat touches on the way from one to another. It never skips one. */
export function stopsBetween(from: number, to: number): number[] {
  const step = Math.sign(to - from);
  return Array.from({ length: Math.abs(to - from) }, (_, i) => from + step * (i + 1));
}

/** Where a jumping cat is. `share` runs from 0 to 1, and `lift` is how far it rises above the higher end. */
export function jumpSpot(from: Spot, to: Spot, share: number, lift: number): Spot {
  const top = Math.min(from.y, to.y) - lift;
  // One curve through the start, the top at the halfway point, and the landing.
  const a = 2 * (from.y + to.y - 2 * top);
  const b = to.y - from.y - a;
  return { x: from.x + (to.x - from.x) * share, y: from.y + b * share + a * share * share };
}
