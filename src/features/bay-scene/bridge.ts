// The west half of the Bay Bridge, seen from the island. All numbers are art pixels.

export interface Tower {
  x: number;
  top: number;
  deck: number;
  foot: number;
  width: number;
}

export interface Suspender {
  x: number;
  top: number;
  bottom: number;
}

export interface Spot {
  x: number;
  y: number;
}

export interface Bridge {
  /** Nearest first. */
  towers: Tower[];
  /** The concrete block in the middle, where the two suspension bridges meet. Small scenes have no room for it. */
  anchorage: Spot | null;
  /** The upper road, from beyond the left edge to where the city hides it. */
  road: Spot[];
  /** The cables that carry the network's scores, nearest first. */
  suspenders: Suspender[];
  /** Straight cables on the outer spans, each with plain hangers down to the road. */
  outerCables: [Spot, Spot][];
}

interface Site {
  waterline: number;
  /** Where the closest tower stands. */
  nearTower: number;
  /** Where the first building hides the road. */
  landing: number;
  /** Too narrow for four towers. Two make the same sweep without a tangle. */
  small: boolean;
}

/** Heights above (or below) the waterline. The first tower is closest to us. */
const FULL = [
  { top: 146, deck: 47, foot: -26, width: 15 },
  { top: 84, deck: 27, foot: -9, width: 9 },
  { top: 50, deck: 16, foot: -3, width: 5 },
  { top: 36, deck: 11, foot: 0, width: 4 },
];
const SMALL = [
  { top: 112, deck: 40, foot: -22, width: 13 },
  { top: 50, deck: 16, foot: -4, width: 6 },
];
const LOWEST_SAG = 0.1;
const PIXELS_PER_SUSPENDER = 3.2;
const MOST_SUSPENDERS = 60;

export function planBridge({ waterline, nearTower, landing, small }: Site): Bridge {
  const anchorX = landing - 75;
  const places = small ? [nearTower, landing - 12] : [nearTower, Math.round(nearTower + (anchorX - nearTower) * 0.73), landing - 45, landing - 13];
  const towers = (small ? SMALL : FULL).map(({ top, deck, foot, width }, i) => ({ x: places[i], top: waterline - top, deck: waterline - deck, foot: waterline - foot, width }));
  const [a, b] = towers;
  const last = towers[towers.length - 1];
  const anchorage = small ? null : { x: anchorX, y: Math.round((b.deck + towers[2].deck) / 2) - 6 };

  const start = { x: a.x - 144, y: a.deck - 14 };
  const end = { x: landing, y: last.deck + 1 };
  const top = ({ x, top: y }: Tower) => ({ x, y });
  const count = Math.max(8, Math.min(MOST_SUSPENDERS, Math.round((b.x - a.x) / PIXELS_PER_SUSPENDER)));
  return {
    towers,
    anchorage,
    road: [start, ...towers.map(({ x, deck: y }) => ({ x, y })), end],
    suspenders: anchorage ? [...suspendersBetween(a, b, count), ...suspendersBetween(towers[2], last, 14)] : suspendersBetween(a, b, count),
    outerCables: [
      [start, top(a)],
      ...(anchorage ? ([[top(b), anchorage], [anchorage, top(towers[2])]] as [Spot, Spot][]) : []),
      [top(last), end],
    ],
  };
}

/** How high a line of straight pieces is at one column. */
export function heightAt(line: Spot[], x: number): number {
  const next = Math.max(1, line.findIndex((spot) => spot.x >= x));
  const [p, q] = [line[next - 1], line[next]];
  return p.y + ((q.y - p.y) * (x - p.x)) / (q.x - p.x);
}

/** A spot part of the way from one tower to the next. Things further away sit closer together, as they do in real life. */
export function between(a: Tower, b: Tower, share: number) {
  const [sizeA, sizeB] = [a.deck - a.top, b.deck - b.top];
  const [farA, farB] = [(1 - share) / sizeA, share / sizeB];
  const far = farA + farB;
  return { x: (a.x * farA + b.x * farB) / far, deck: (a.deck * farA + b.deck * farB) / far, size: 1 / far };
}

/** Height of the main cable over the deck, as a share of the tower. It hangs in a curve between towers. */
const hang = (share: number) => LOWEST_SAG + (1 - LOWEST_SAG) * (2 * share - 1) ** 2;

/** The vertical cables between two towers, nearest first. */
export function suspendersBetween(a: Tower, b: Tower, count: number): Suspender[] {
  return Array.from({ length: count }, (_, i) => {
    const share = (i + 1) / (count + 1);
    const { x, deck, size } = between(a, b, share);
    return { x: Math.round(x), top: Math.round(deck - size * hang(share)), bottom: Math.round(deck) };
  }).filter((each, i, all) => i === 0 || each.x > all[i - 1].x + 1);
}

/** The main cable from one tower to the next, one spot per column. */
export function cableBetween(a: Tower, b: Tower): Spot[] {
  const spots: Spot[] = [];
  for (let i = 0; i <= 200; i++) {
    const { x, deck, size } = between(a, b, i / 200);
    const column = Math.round(x);
    if (spots[spots.length - 1]?.x !== column) spots.push({ x: column, y: Math.round(deck - size * hang(i / 200)) });
  }
  spots[spots.length - 1] = { x: b.x, y: b.top };
  return spots;
}
