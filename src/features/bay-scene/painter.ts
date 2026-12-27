import { cableBetween, heightAt, planBridge, type Bridge, type Spot, type Tower } from './bridge.ts';
import { buildings, hillAt, islandAt, isSmall, LANDING, landmarks, salesforceHalfWidth, shiftFor } from './city.ts';
import type { Paint, Palette } from './palette.ts';

export interface Moment {
  /** Counts up a few times a second. Everything that moves steps with it. */
  tick: number;
  /** How far down the page the visitor is, from 0 to 1. One night passes. */
  night: number;
  /** How well the network was doing, newest first, each from 0 to 1. */
  scores: readonly number[];
  /** The pointer in art pixels, or null. */
  pointer: Spot | null;
}

interface Layer {
  canvas: HTMLCanvasElement;
  on: CanvasRenderingContext2D;
}

const WATERLINE = 0.72;
/** Stars, as shares of the sky. They draw a sitting cat. */
const STARS: [number, number][] = [[0.795, 0.3], [0.805, 0.13], [0.83, 0.2], [0.862, 0.2], [0.89, 0.12], [0.898, 0.29], [0.873, 0.42], [0.82, 0.42], [0.845, 0.35]];
const STAR_LINES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]];
const LONE_STARS: [number, number][] = [[0.3, 0.09], [0.44, 0.3], [0.61, 0.07], [0.7, 0.46], [0.955, 0.52], [0.2, 0.42]];

/** Three gulls, as starting places in the morning sky. */
const GULLS: [number, number][] = [[0.72, 0.34], [0.76, 0.27], [0.9, 0.46]];

/** A fixed, scattered-looking number from 0 to 1 for a pair of numbers. */
const scatter = (a: number, b: number) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

function createLayer(): Layer {
  const canvas = document.createElement('canvas');
  return { canvas, on: canvas.getContext('2d')! };
}

/** Draws the bay on a small canvas, one art pixel at a time. */
export class BayPainter {
  private readonly context: CanvasRenderingContext2D;
  /** What never moves, back to front. Fog slips in behind the city, and windows behind the bridge. */
  private readonly layers = { hills: createLayer(), city: createLayer(), bridge: createLayer() };
  private palette: Palette;
  private morning = false;
  private width = 0;
  private height = 0;
  private waterline = 0;
  private cityShift = 0;
  private bridge!: Bridge;
  /** Lights that shine on the water: column, color and how strong. */
  private lamps: { x: number; paint: Paint; from: number; sleeps: number }[] = [];

  constructor(canvas: HTMLCanvasElement, palette: Palette) {
    this.context = canvas.getContext('2d')!;
    this.palette = palette;
  }

  /** `nearTower` is the column where the closest bridge tower should stand. */
  resize(width: number, height: number, nearTower: number) {
    this.width = width;
    this.height = height;
    this.waterline = Math.round(height * WATERLINE);
    this.cityShift = shiftFor(width);
    this.bridge = planBridge({ waterline: this.waterline, nearTower, landing: LANDING + this.cityShift, small: isSmall(width) });
    this.paintLayers();
  }

  usePalette(palette: Palette, morning: boolean) {
    this.palette = palette;
    this.morning = morning;
    if (this.width) this.paintLayers();
  }

  private rect(paint: Paint, x: number, y: number, width: number, height: number, on = this.context) {
    on.fillStyle = this.palette[paint];
    on.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
  }

  private line(paint: Paint, spots: Spot[], on = this.context) {
    spots.forEach(({ x, y }, i) => {
      const from = i ? Math.min(spots[i - 1].y, y) : y;
      const to = i ? Math.max(spots[i - 1].y - 1, y) : y;
      this.rect(paint, x, from, 1, Math.max(1, to - from + 1), on);
    });
  }

  // ---- What never moves ----

  private paintLayers() {
    for (const { canvas } of Object.values(this.layers)) {
      canvas.width = this.width;
      canvas.height = this.height;
    }
    this.paintHills(this.layers.hills.on);
    this.paintSutro(this.layers.hills.on);
    this.paintCity(this.layers.city.on);
    this.paintBridge(this.layers.bridge.on);
  }

  private paintCity(on: CanvasRenderingContext2D) {
    for (const shade of ['far', 'middle', 'near'] as const) {
      if (shade === 'near') this.paintTall(on);
      for (const building of buildings.filter((each) => each.shade === shade)) {
        const x = building.x + this.cityShift;
        const top = this.waterline - building.height;
        this.rect(shade, x, top, building.width, building.height, on);
        for (const [inset, wide, tall] of building.roof ?? []) this.rect(shade, x + inset, top - tall, wide, tall, on);
        // Only the side facing the bridge catches light, and only near the top.
        if (shade !== 'far') this.rect('edge', x, top, 1, Math.round(building.height * 0.55), on);
      }
    }
    this.paintFerryBuilding(on);
    this.paintCoit(on);
  }

  private paintHills(on: CanvasRenderingContext2D) {
    for (let x = 0; x < this.width; x++) {
      // Hills climb in steps of two, which reads as drawn and not computed.
      const tall = Math.floor(hillAt(x - this.cityShift) / 2) * 2;
      this.rect('hill', x, this.waterline - tall, 1, tall, on);
    }
  }

  private paintSutro(on: CanvasRenderingContext2D) {
    const x = landmarks.sutro + this.cityShift;
    const foot = this.waterline - 26;
    for (const side of [-1, 1]) {
      for (let y = 0; y < 22; y++) this.rect('edge', x + side * (y < 9 ? 3 - Math.floor(y / 5) : 2), foot - y, 1, 1, on);
      this.rect('edge', x + side * 3, foot - 30, 1, 9, on);
    }
    this.rect('edge', x, foot - 32, 1, 11, on);
    for (const [y, wide] of [[9, 5], [15, 5], [21, 7]]) this.rect('edge', x - (wide - 1) / 2, foot - y, wide, 1, on);
  }

  /** The three towers with their own shapes: 181 Fremont, Salesforce and the Transamerica Pyramid. */
  private paintTall(on: CanvasRenderingContext2D) {
    const base = this.waterline;
    const fremont = landmarks.fremont + this.cityShift;
    this.rect('middle', fremont - 4, base - 54, 9, 54, on);
    for (let i = 0; i < 7; i++) this.rect('middle', fremont - 4 + i, base - 54 - i, 9 - i, 1, on);
    this.rect('middle', fremont + 3, base - 68, 1, 8, on);

    const salesforce = landmarks.salesforce + this.cityShift;
    for (let y = 0; y <= 82; y++) {
      const half = salesforceHalfWidth(y);
      this.rect('middle', salesforce - half, base - y - 1, half * 2 + 1, 1, on);
      this.rect('edge', salesforce - half, base - y - 1, 1, 1, on);
    }

    const pyramid = landmarks.pyramid + this.cityShift;
    for (let y = 0; y < 69; y++) {
      const half = Math.max(0, Math.floor(8 - y / 7.6));
      this.rect('middle', pyramid - half, base - y - 1, half * 2 + 1, 1, on);
      this.rect('edge', pyramid - half, base - y - 1, 1, 1, on);
    }
    // The two "wings" that hold its lift and stairs
    this.rect('middle', pyramid - 6, base - 47, 1, 13, on);
    this.rect('middle', pyramid + 6, base - 47, 1, 13, on);
  }

  private paintFerryBuilding(on: CanvasRenderingContext2D) {
    const x = landmarks.ferryBuilding + this.cityShift;
    const base = this.waterline;
    this.rect('steel', x - 21, base - 5, 43, 5, on);
    for (let i = x - 19; i < x + 21; i += 3) this.rect('near', i, base - 4, 2, 3, on);
    this.rect('steel', x - 3, base - 20, 7, 16, on);
    this.rect('steel-lit', x - 3, base - 20, 1, 15, on);
    this.rect('steel', x - 1, base - 23, 3, 3, on);
    this.rect('steel', x, base - 26, 1, 3, on);
  }

  private paintCoit(on: CanvasRenderingContext2D) {
    const x = landmarks.coit + this.cityShift;
    const foot = this.waterline - 20;
    // Lit from below at night: a plain column with arches near the top and a smaller crown.
    this.rect('lamp', x - 2, foot - 13, 3, 14, on);
    this.rect('steel-lit', x + 1, foot - 13, 2, 14, on);
    this.rect('lamp', x - 1, foot - 15, 3, 2, on);
    for (const arch of [-1, 1]) this.rect('steel', x + arch, foot - 11, 1, 2, on);
  }

  private paintBridge(on: CanvasRenderingContext2D) {
    const { towers, anchorage, road, outerCables } = this.bridge;
    const [near] = towers;
    const last = road[road.length - 1].x;
    const thicknessAt = (x: number) => {
      const share = Math.max(0, Math.min(1, (x - near.x) / (last - near.x)));
      return Math.max(2, Math.round((near.width * (1 - share) + 3.5 * share) * 0.55));
    };
    // Two roads, one over the other. The openings between them are real, with one slanted beam in each.
    for (let x = 0; x < last; x++) {
      const y = Math.round(heightAt(road, x));
      const thick = thicknessAt(x);
      this.rect('steel-lit', x, y, 1, 1, on);
      if (thick < 4) {
        this.rect('steel', x, y + 1, 1, thick - 1, on);
        continue;
      }
      const panel = thick + 1;
      const at = x % panel;
      this.rect('steel', x, y + 1, 1, 1, on);
      this.rect('steel', x, y + thick - 1, 1, 1, on);
      if (at === 0) this.rect('steel', x, y + 1, 1, thick - 1, on);
      else this.rect('steel', x, y + 1 + (Math.floor(x / panel) % 2 ? at : panel - at) * ((thick - 2) / panel), 1, 1, on);
    }

    for (const [from, to] of outerCables) {
      const spots = Array.from({ length: to.x - from.x + 1 }, (_, i) => ({ x: from.x + i, y: Math.round(from.y + ((to.y - from.y) * i) / (to.x - from.x)) }));
      const gap = Math.max(3, Math.round(thicknessAt(Math.max(from.x, 0)) * 0.7));
      for (const { x, y } of spots) if (x > 0 && x < last && (x - from.x) % gap === 0) this.rect('steel', x, y, 1, Math.max(0, Math.round(heightAt(road, x)) - y), on);
      this.line('steel-lit', spots, on);
    }
    this.line('steel-lit', cableBetween(towers[0], towers[1]), on);
    if (anchorage) {
      this.line('steel-lit', cableBetween(towers[2], towers[3]), on);
      const tall = this.waterline - anchorage.y + 2;
      this.rect('steel', anchorage.x - 5, anchorage.y, 10, tall, on);
      this.rect('steel-lit', anchorage.x - 5, anchorage.y, 1, tall, on);
    }
    for (const tower of [...towers].reverse()) this.paintTower(on, tower);
    if (anchorage) this.paintIsland(on, near.x * 0.82);
  }

  /** Dark, close and full of trees. The road comes out of it. */
  private paintIsland(on: CanvasRenderingContext2D, reach: number) {
    for (let x = 0; x < reach; x++) {
      const tall = islandAt(x, reach);
      this.rect('hill', x, this.waterline - tall, 1, tall + 3, on);
      this.rect('far', x, this.waterline - tall, 1, 1 + Math.floor(scatter(x, 9) * 3), on);
    }
  }

  private paintTower(on: CanvasRenderingContext2D, { x, top, deck, foot, width }: Tower) {
    const leg = Math.max(1, Math.round(width / 5));
    const left = x - Math.floor(width / 2);
    const right = left + width - leg;
    const panels = width > 7 ? 3 : 2;
    const tall = (deck - top) / panels;
    if (width > 4) {
      for (let panel = 0; panel < panels; panel++) {
        for (let i = 0; i < width; i++) {
          const y = top + panel * tall + (i / (width - 1)) * tall;
          this.rect('steel', left + i, y, 1, Math.ceil(tall / width), on);
          this.rect('steel', right + leg - 1 - i, y, 1, Math.ceil(tall / width), on);
        }
        this.rect('steel', left, top + panel * tall, width, Math.max(1, leg - 1), on);
      }
    }
    for (const side of [left, right]) this.rect('steel', side, top, leg, foot - top, on);
    this.rect('steel-lit', right, top, Math.max(1, leg - 2), foot - top, on);
    this.rect('steel', left - 1, foot - Math.ceil(width / 3), width + 2, Math.ceil(width / 3), on);
  }

  // ---- What moves ----

  paint(moment: Moment) {
    const { context, width, height, waterline, layers } = this;
    this.lamps = [];
    this.paintSky(moment);
    this.rect('water', 0, waterline, width, height - waterline);
    context.drawImage(layers.hills.canvas, 0, 0);
    this.paintFog(moment);
    context.drawImage(layers.city.canvas, 0, 0);
    this.paintWindows(moment);
    context.drawImage(layers.bridge.canvas, 0, 0);
    this.paintCableLights(moment);
    this.paintCars(moment);
    this.paintWater(moment);
    this.paintFerry(moment);
  }

  /** Flat bands of sky. Toward morning, the light at the bottom climbs. */
  private paintSky({ tick, night, pointer }: Moment) {
    const { width, waterline } = this;
    this.rect('sky', 0, 0, width, waterline);
    const bands: [Paint, number, number][] = [['haze', 74 + night * 40, 3], ['glow', 38 + night * 34, 2], ['dawn', Math.max(0, night - 0.45) * 62, 1]];
    for (const [paint, tall, step] of bands) {
      if (tall < 1) continue;
      this.rect(paint, 0, waterline - tall, width, tall);
      // A broken row of long strokes above each band, laid like brush marks.
      for (let x = -20; x < width; x += 46) {
        const at = scatter(x, step);
        this.rect(paint, x + at * 30, waterline - tall - 2, 14 + at * 22, 1);
        this.rect(paint, x + at * 18 + 12, waterline - tall - 4 - step, 6 + at * 12, 1);
      }
    }
    if (this.morning) return this.paintGulls(tick);
    const sky = waterline - 60;
    const place = ([x, y]: [number, number]) => ({ x: Math.round(x * width), y: Math.round(y * sky) });
    LONE_STARS.forEach((star, i) => {
      const { x, y } = place(star);
      this.rect((tick + i * 7) % 40 < 3 ? 'edge' : 'steel-lit', x, y, 1, 1);
    });
    // Come close, and the stars turn out to be a cat.
    const cat = STARS.map(place);
    if (pointer && Math.hypot(pointer.x - 0.845 * width, pointer.y - 0.27 * sky) < 40) {
      for (const [from, to] of STAR_LINES) {
        const [p, q] = [cat[from], cat[to]];
        const steps = Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y));
        for (let i = 2; i < steps - 1; i += 2) this.rect('light-dim', p.x + ((q.x - p.x) * i) / steps, p.y + ((q.y - p.y) * i) / steps, 1, 1);
      }
    }
    cat.forEach(({ x, y }, i) => this.rect(i % 4 === 1 ? 'light-peak' : 'steel-lit', x, y, 1, 1));
  }

  private paintGulls(tick: number) {
    GULLS.forEach(([x, y], i) => {
      const left = Math.round((x * this.width + tick * 0.35) % (this.width + 20)) - 10;
      const top = Math.round(y * (this.waterline - 60));
      const up = Math.floor(tick / 3 + i * 2) % 4 < 2;
      this.rect('steel', left, top, 1, 1);
      for (const side of [-1, 1]) {
        this.rect('steel', left + side, top - 1, 1, 1);
        this.rect('steel', left + side * 2, up ? top - 2 : top - 1, 1, 1);
        this.rect('steel', left + side * 3, up ? top - 2 : top, 1, 1);
      }
    });
  }

  /** Karl, the city's fog: one bank with a stepped top, rolling in behind downtown. He is deepest in the middle of the night. */
  private paintFog({ tick, night }: Moment) {
    const deep = Math.sin(Math.PI * Math.min(1, night * 1.15));
    const drift = tick / 14;
    // He arrives from the ocean on the right, and thins out over the water.
    const start = 268 + this.cityShift;
    for (let x = Math.max(0, start - (start % 4)); x < this.width; x += 4) {
      const share = Math.min(1, (x - start) / 150);
      const roll = 4 * Math.sin((x + drift * 4) / 17) + 3 * Math.sin((x - drift * 3) / 8);
      const top = Math.round((14 + share * (34 + deep * 10) + roll) / 2) * 2;
      const bottom = Math.round((12 + 2 * Math.sin((x + drift * 5) / 11)) / 2) * 2;
      if (top <= bottom) continue;
      this.rect('fog', x, this.waterline - top, 4, top - bottom);
      this.rect('fog-lit', x, this.waterline - top, 4, 2);
      // Loose wisps above him
      if (scatter(x, 21) > 0.72) this.rect('fog', x + 2, this.waterline - top - 5, 10, 1);
    }
  }

  private paintWindows({ tick, night }: Moment) {
    const base = this.waterline;
    for (const { x, height, lit = [], sleeps = 1 } of buildings) {
      if (night > sleeps) continue;
      const left = x + this.cityShift;
      for (const [floor, column, count] of lit) {
        for (let i = 0; i < count; i++) this.rect((column + floor) % 5 ? 'lamp' : 'warm', left + column + i, base - floor, 1, 1);
      }
      if (lit.length) this.lamps.push({ x: left + lit[0][1], paint: 'warm', from: height / 6, sleeps });
    }
    const salesforce = landmarks.salesforce + this.cityShift;
    // The lit crown, with the pattern moving slowly around it
    for (let y = 72; y <= 80; y++) {
      const half = salesforceHalfWidth(y) - 1;
      for (let i = -half; i <= half; i++) if ((i + y + Math.floor(tick / 5)) % 4 === 0) this.rect(y % 3 ? 'light' : 'light-peak', salesforce + i, base - y, 1, 1);
    }
    for (const [floor, from, count] of [[60, -5, 7], [59, -5, 3], [44, 0, 6], [31, -6, 4], [30, -6, 5], [18, -2, 7]]) {
      if (night < 0.35 + floor / 130) this.rect('lamp', salesforce + from, base - floor, count, 1);
    }
    this.lamps.push({ x: salesforce, paint: 'light', from: 8, sleeps: 1 });

    const pyramid = landmarks.pyramid + this.cityShift;
    this.rect('light-peak', pyramid, base - 70, 1, 2);
    for (const [floor, from, count] of [[41, -1, 3], [28, -4, 3], [27, -4, 5], [12, 1, 4]]) if (night < 0.6) this.rect('lamp', pyramid + from, base - floor, count, 1);

    const ferry = landmarks.ferryBuilding + this.cityShift;
    // A round clock face with two hands
    this.rect('lamp', ferry - 1, base - 18, 3, 5);
    this.rect('lamp', ferry - 2, base - 17, 5, 3);
    this.rect('near', ferry, base - 17, 1, 2);
    this.rect('near', ferry + 1, base - 16, 1, 1);
    for (let i = ferry - 18; i < ferry + 20; i += 6) this.rect('warm', i, base - 2, 1, 1);
    this.lamps.push({ x: ferry, paint: 'lamp', from: 3, sleeps: 1 });

    // Red lamps that warn planes. They take turns.
    const sutro = landmarks.sutro + this.cityShift;
    for (const [i, x, y] of [[0, sutro - 3, 57], [1, sutro, 59], [2, sutro + 3, 57]]) if (Math.floor(tick / 6) % 3 !== i) this.rect('warning', x, base - y, 1, 1);
    this.paintWindowCat(tick);
  }

  /** One apartment never sleeps: somebody's cat is in the window. */
  private paintWindowCat(tick: number) {
    const x = landmarks.cat + this.cityShift;
    const y = this.waterline - 9;
    this.rect('warm', x - 2, y - 5, 8, 7);
    this.rect('lamp', x - 1, y - 4, 6, 5);
    this.rect('near', x, y - 1, 3, 2);
    this.rect('near', x, y - 3, 3, 2);
    this.rect('near', x, y - 4, 1, 1);
    this.rect('near', x + 2, y - 4, 1, 1);
    const up = tick % 60 < 6;
    this.rect('near', x + 3, up ? y - 2 : y, 1, up ? 3 : 1);
    this.lamps.push({ x: x + 1, paint: 'warm', from: 2, sleeps: 1 });
  }

  /** Each cable is one moment of the network's training. The better it did, the higher the lights reach. */
  private paintCableLights({ tick, scores, pointer }: Moment) {
    this.bridge.suspenders.forEach(({ x, top, bottom }, i) => {
      this.rect('steel', x, top + 1, 1, bottom - top - 1);
      const score = scores[i] ?? 0;
      const reach = Math.round((bottom - top - 1) * score);
      const near = pointer !== null && Math.abs(pointer.x - x) < 7 && pointer.y > top - 12 && pointer.y < bottom + 12;
      for (let up = 1; up <= bottom - top - 1; up++) {
        // Real strings of lights have gaps between the bulbs.
        if (up % 3 === 0) continue;
        const y = bottom - up;
        // Pointing at a cable makes it brighter, but never taller.
        if (up > reach) this.rect('light-dim', x, y, 1, 1);
        else this.rect(near || (up + i * 3 - tick) % 17 === 0 ? 'light-peak' : 'light', x, y, 1, 1);
      }
      if (score > 0.15 && i % 2 === 0) this.lamps.push({ x, paint: 'light', from: 4, sleeps: 1 });
    });
    for (const { x, top } of this.bridge.towers.slice(0, 2)) if (tick % 16 < 11) this.rect('warning', x, top - 2, 1, 1);
  }

  private paintCars({ tick, night }: Moment) {
    const { road, towers } = this.bridge;
    const last = road[road.length - 1].x;
    const count = Math.round(13 - night * 8);
    for (let i = 0; i < count; i++) {
      const coming = i % 2 === 0;
      const x = Math.floor(coming ? last - ((tick * 0.8 + i * 53) % last) : (tick * 0.7 + i * 61) % last);
      this.rect(coming ? 'lamp' : 'warning', x, Math.round(heightAt(road, x)) - 1, x < towers[1].x ? 2 : 1, 1);
    }
  }

  /** Reflections are broken strokes straight under their light. They stop before the words near the shore. */
  private paintWater({ tick, night }: Moment) {
    const { width, height, waterline } = this;
    const deep = height - waterline;
    const beat = Math.floor(tick / 3);
    for (let i = 0; i < width / 5; i++) {
      const y = scatter(i, 3) ** 1.6 * deep;
      const long = 3 + (y / deep) * 16 * scatter(i, 4);
      this.rect('ripple', ((scatter(i, 5) * width + beat * (0.4 + y / deep)) % (width + 20)) - 10, waterline + 3 + y, long, 1);
    }
    for (const { x, paint, from, sleeps } of this.lamps) {
      if (night > sleeps) continue;
      for (let y = from; y < deep * (isSmall(width) ? 0.3 : 0.5); y += 2 + Math.floor(y / 11)) {
        const at = scatter(x + beat * 0.13 * (1 + (y % 3)), y);
        if (at < 0.18 + (y / deep) * 0.55) continue;
        const long = 1 + Math.round((y / deep) * 5 * at);
        const strong = y < deep * 0.16;
        this.rect(paint === 'light' ? (strong ? 'light' : 'light-dim') : strong ? 'warm' : 'steel', x - long / 2 + (at - 0.5) * (y / deep) * 9, waterline + y, long, 1);
      }
    }
  }

  /** The ferry crosses while you scroll, and is home by the end of the page. */
  private paintFerry({ tick, night }: Moment) {
    const home = landmarks.ferryBuilding + this.cityShift - 40;
    const x = Math.round(this.width * 0.3 + (home - this.width * 0.3) * Math.min(1, night * 1.05));
    const y = this.waterline + Math.round((isSmall(this.width) ? 10 : 24) * (1 - night) + night * 6) + (Math.floor(tick / 8) % 2);
    this.rect('edge', x, y, 24, 3);
    this.rect('steel', x + 1, y + 3, 21, 1);
    this.rect('edge', x + 4, y - 3, 15, 3);
    this.rect('edge', x + 12, y - 5, 5, 2);
    for (let i = 0; i < 6; i++) this.rect('lamp', x + 5 + i * 2 + (i > 2 ? 1 : 0), y - 2, 1, 1);
    this.rect('light-dim', x - 7, y + 4, 6, 1);
    this.rect('ripple', x - 16, y + 5, 11, 1);
  }
}
