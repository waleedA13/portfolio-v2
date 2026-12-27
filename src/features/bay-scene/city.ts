/*
  Downtown, placed by hand. x is where a building would be on a scene 480 wide, and heights
  are above the waterline. Landmarks stand at their real bearings from Treasure Island.
*/

export type Shade = 'far' | 'middle' | 'near';

export interface Building {
  x: number;
  width: number;
  height: number;
  shade: Shade;
  /** Extra steps on the roof: [inset from the left, width, height]. */
  roof?: [number, number, number][];
  /** Lit windows: [height of the floor, first column, how many]. */
  lit?: [number, number, number][];
  /** When its lights go out, from 0 (first) to 1 (never). */
  sleeps?: number;
}

export const buildings: Building[] = [
  { x: 326, width: 12, height: 24, shade: 'far' },
  { x: 343, width: 12, height: 29, shade: 'far', roof: [[4, 4, 4]] },
  { x: 353, width: 9, height: 41, shade: 'far', roof: [[0, 6, 3]] },
  { x: 384, width: 12, height: 34, shade: 'far' },
  { x: 395, width: 9, height: 46, shade: 'far', roof: [[2, 5, 2]] },
  { x: 428, width: 10, height: 31, shade: 'far' },
  { x: 440, width: 12, height: 26, shade: 'far', roof: [[3, 3, 5]] },
  { x: 452, width: 9, height: 20, shade: 'far' },

  // One Rincon Hill and its shorter twin
  { x: 328, width: 8, height: 47, shade: 'middle', roof: [[1, 6, 2]], lit: [[40, 1, 2], [34, 4, 2], [21, 1, 3], [20, 1, 1], [12, 3, 2]], sleeps: 0.7 },
  { x: 337, width: 9, height: 55, shade: 'middle', roof: [[1, 7, 2], [2, 5, 3]], lit: [[48, 2, 3], [43, 5, 2], [37, 1, 2], [36, 1, 4], [25, 4, 3], [14, 1, 2]], sleeps: 0.9 },
  // Millennium Tower
  { x: 350, width: 9, height: 50, shade: 'middle', roof: [[1, 3, 2]], lit: [[44, 1, 5], [31, 3, 4], [30, 3, 2], [18, 1, 3]], sleeps: 0.45 },
  // 555 California: wide and dark
  { x: 402, width: 17, height: 58, shade: 'middle', roof: [[2, 3, 1], [8, 3, 1], [13, 2, 1]], lit: [[52, 2, 6], [40, 9, 5], [39, 9, 3], [26, 3, 4]], sleeps: 0.3 },
  { x: 386, width: 8, height: 24, shade: 'near', lit: [[18, 2, 3], [11, 4, 2]], sleeps: 0.5 },
  // The four slabs of the Embarcadero Center
  { x: 396, width: 7, height: 37, shade: 'near', roof: [[0, 4, 2]], lit: [[30, 1, 4], [22, 2, 3], [21, 2, 3], [13, 1, 2]], sleeps: 0.25 },
  { x: 404, width: 7, height: 34, shade: 'near', roof: [[0, 4, 2]], lit: [[27, 1, 2], [15, 1, 5]], sleeps: 0.55 },
  { x: 412, width: 7, height: 31, shade: 'near', roof: [[0, 4, 2]], lit: [[24, 2, 4], [23, 4, 2], [12, 1, 3]], sleeps: 0.4 },
  { x: 443, width: 8, height: 40, shade: 'near', roof: [[0, 5, 2]], lit: [[33, 1, 5], [25, 3, 3], [14, 1, 4], [13, 1, 1]], sleeps: 0.6 },
  // Along the water
  { x: 325, width: 15, height: 13, shade: 'near', roof: [[9, 4, 3]], lit: [[8, 2, 3], [5, 9, 2]], sleeps: 0.8 },
  { x: 342, width: 12, height: 17, shade: 'near', lit: [[12, 2, 4], [6, 6, 3]], sleeps: 0.2 },
  { x: 356, width: 14, height: 14, shade: 'near', roof: [[2, 6, 4]], lit: [[9, 8, 3], [4, 2, 4]], sleeps: 0.5 },
  { x: 372, width: 13, height: 19, shade: 'near', lit: [[14, 1, 3], [13, 1, 2], [7, 7, 4]], sleeps: 0.65 },
  { x: 422, width: 11, height: 16, shade: 'near', lit: [[11, 2, 2], [6, 5, 4]], sleeps: 0.35 },
  { x: 434, width: 9, height: 22, shade: 'near', roof: [[5, 3, 3]], lit: [[16, 2, 2], [9, 1, 3]], sleeps: 0.75 },
  { x: 452, width: 12, height: 12, shade: 'near', lit: [[8, 2, 3], [4, 7, 2]], sleeps: 0.4 },
  { x: 465, width: 20, height: 9, shade: 'near', lit: [[5, 3, 2], [5, 12, 3]], sleeps: 0.3 },
];

/** Half the width of the Salesforce Tower at each height. Straight, then rounding in like a thumb. */
export function salesforceHalfWidth(height: number): number {
  const full = 8;
  if (height < 46) return full;
  if (height > 82) return -1;
  return Math.round(full * Math.sqrt(1 - ((height - 46) / 38) ** 2.6));
}

export const landmarks = { salesforce: 373, fremont: 362, sutro: 437, pyramid: 424, ferryBuilding: 397, coit: 471, cat: 425 };

/** The column where the first building hides the end of the bridge. */
export const LANDING = 325;
const SMALL_SCENE = 400;
const SHOWS_WITHOUT_ROOM = 450;

export const isSmall = (width: number) => width < SMALL_SCENE;

/**
 * How far to move the city so it sits against the right edge. Small scenes cut off what is
 * right of the Transamerica Pyramid, so the bridge has room to land on the left.
 */
export const shiftFor = (width: number) => width - (isSmall(width) ? SHOWS_WITHOUT_ROOM : 480);

/** The hill behind the city, and Telegraph Hill on the right, as heights above the water. */
export function hillAt(x: number): number {
  const twinPeaks = 28 * Math.exp(-(((x - 430) / 44) ** 2)) + 4 * Math.exp(-(((x - 404) / 9) ** 2));
  const telegraph = 21 * Math.exp(-(((x - 472) / 17) ** 2));
  const ridge = 9 * Math.exp(-(((x - 350) / 40) ** 2));
  return Math.round(Math.max(twinPeaks, telegraph, ridge));
}

/** Yerba Buena Island, where the bridge comes out of the ground, as heights above the water. x counts from the left edge. */
export function islandAt(x: number, reach: number): number {
  if (x >= reach) return 0;
  const share = 0.5 + 0.5 * Math.cos((Math.PI * x) / reach);
  // Trees make the outline bumpy.
  const trees = 3 * Math.abs(Math.sin(x * 0.9)) + 2 * Math.abs(Math.sin(x * 0.37 + 1));
  return Math.round(84 * share + trees * Math.min(1, share * 6));
}
