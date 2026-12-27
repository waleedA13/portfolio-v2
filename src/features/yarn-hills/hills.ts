// A made-up "loss landscape": the height at each spot is how wrong a model would be there.
// Learning means walking downhill. Both coordinates run from 0 to 1.

export interface Spot {
  x: number;
  y: number;
}

export interface Bump extends Spot {
  height: number;
}

/** x, y, width and height of each hill. Negative heights are valleys. */
const HILLS: [number, number, number, number][] = [
  [0.12, 0.22, 0.2, 0.8],
  [0.42, 0.62, 0.17, 0.9],
  [0.64, 0.16, 0.15, 0.7],
  [0.93, 0.42, 0.13, 0.85],
  [0.62, 0.98, 0.18, 0.6],
  [0.8, 0.72, 0.15, -1],
  [0.52, 0.3, 0.11, -0.55],
  [0.2, 0.85, 0.16, -0.6],
];
export const BUMP_WIDTH = 0.09;
/** Yarn can't get closer to the border than this. */
const EDGE = 0.01;

const bell = (dx: number, dy: number, width: number) => Math.exp(-(dx * dx + dy * dy) / (2 * width * width));

/** The gentle ripple gives the hills stripes, like a tabby's coat. */
export function heightAt(x: number, y: number, bump?: Bump | null): number {
  let height = 0.07 * Math.sin(11 * x + 3 * Math.sin(5 * y)) + 0.05 * Math.sin(9 * y - 2 * x);
  for (const [hx, hy, width, tall] of HILLS) height += tall * bell(x - hx, y - hy, width);
  if (bump) height += bump.height * bell(x - bump.x, y - bump.y, BUMP_WIDTH);
  return height;
}

export function slopeAt(x: number, y: number, bump?: Bump | null): Spot {
  const e = 0.0005;
  return {
    x: (heightAt(x + e, y, bump) - heightAt(x - e, y, bump)) / (2 * e),
    y: (heightAt(x, y + e, bump) - heightAt(x, y - e, bump)) / (2 * e),
  };
}

/** Gradient descent with momentum. Call `step` until it returns false. */
export class Yarn {
  readonly path: Spot[];
  at: Spot;
  private speed: Spot = { x: 0, y: 0 };

  get steps() {
    return this.path.length - 1;
  }

  constructor(start: Spot) {
    this.at = { ...start };
    this.path = [{ ...start }];
  }

  step(bump?: Bump | null): boolean {
    const slope = slopeAt(this.at.x, this.at.y, bump);
    this.speed = { x: 0.9 * this.speed.x - 0.00016 * slope.x, y: 0.9 * this.speed.y - 0.00016 * slope.y };
    const inside = (value: number) => Math.max(EDGE, Math.min(1 - EDGE, value));
    const next = { x: inside(this.at.x + this.speed.x), y: inside(this.at.y + this.speed.y) };
    const moved = Math.hypot(next.x - this.at.x, next.y - this.at.y);
    this.at = next;
    this.path.push(next);
    return moved > 0.00004 && this.path.length < 2400;
  }
}

export const lowestSpot: Spot & { height: number } = (() => {
  let best = { x: 0, y: 0, height: Infinity };
  for (let x = 0.01; x < 1; x += 0.01) {
    for (let y = 0.01; y < 1; y += 0.01) {
      const height = heightAt(x, y);
      if (height < best.height) best = { x, y, height };
    }
  }
  return best;
})();

export type Ending = 'lowest' | 'dip' | 'flat' | 'edge';

/** Why the yarn stopped where it did. */
export function endingAt({ x, y }: Spot, bump?: Bump | null): Ending {
  const height = heightAt(x, y, bump);
  if (height < lowestSpot.height + 0.03) return 'lowest';
  if (Math.min(x, y, 1 - x, 1 - y) <= EDGE) return 'edge';
  const around = Array.from({ length: 16 }, (_, i) => (i / 16) * 2 * Math.PI);
  return around.every((turn) => heightAt(x + 0.02 * Math.cos(turn), y + 0.02 * Math.sin(turn), bump) > height) ? 'dip' : 'flat';
}
