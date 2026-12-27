import type { Network, Sample } from './network.ts';
import { NEURONS } from './network.ts';

export interface Point {
  /** Both run from -1 to 1. Up is positive y. */
  x: number;
  y: number;
}

export interface FieldColors {
  page: string;
  text: string;
  henry: string;
  nami: string;
}

export interface FieldState {
  network: Network;
  samples: readonly Sample[];
  cursor: Point | null;
  /** Which cat the next print belongs to. */
  brush: 0 | 1;
}

const DOT_SPACING_REM = 0.8;
const MOST_DOTS = 6500;
const SPOTLIGHT_REM = 6;
/** How fast dots shrink outside the stage, and how small they get. */
const FADE_REM = 9;
const FAINTEST = 0.16;
/** Dots shrink to nothing this close to text, so the words stay readable. */
const QUIET_REM = 1.4;
/** How far past the stage's edge a print may still land. */
const MARGIN = 1.03;
const TILE_COLUMNS = 20;
const TILE_ROWS = 13;

/** Screen pixels for each pixel of a paw print. */
const PAW_PIXEL = 2;
const PAW = ['  oo oo  ', '  oo oo  ', 'oo     oo', 'oo ooo oo', '  ooooo  ', ' ooooooo ', ' ooooooo ', '  oo oo  '];

function pawPath(): Path2D {
  const path = new Path2D();
  PAW.forEach((row, y) => [...row].forEach((mark, x) => mark === 'o' && path.rect((x - 4.5) * PAW_PIXEL, (y - 4) * PAW_PIXEL, PAW_PIXEL, PAW_PIXEL)));
  return path;
}

const rootSize = () => parseFloat(getComputedStyle(document.documentElement).fontSize);

function toRgb(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
}

/** How far a spot is from a box. 0 means inside it. */
const distanceTo = (box: DOMRect, x: number, y: number) =>
  Math.hypot(Math.max(box.left - x, x - box.right, 0), Math.max(box.top - y, y - box.bottom, 0));

export class FieldPainter {
  private readonly canvas: HTMLCanvasElement;
  private readonly stage: HTMLElement;
  private readonly quiet: HTMLElement[];
  private readonly tiles: HTMLCanvasElement[];
  private readonly paw = pawPath();
  private width = 0;
  private height = 0;
  private rem = 16;
  /** The stage's box inside the canvas, in pixels. */
  private box = { left: 0, top: 0, width: 1, height: 1 };
  private spacing = 1;
  private columns = 0;
  private rows = 0;
  /** How big each dot may get, from 0 to 1. */
  private strengths = new Float32Array(0);

  /**
   * The canvas covers the whole block. The stage is the part of it where prints go, from -1 to 1.
   * Around the stage the same network keeps guessing, and the dots fade into the background.
   * They also make room for the quiet elements.
   */
  constructor(canvas: HTMLCanvasElement, stage: HTMLElement, quiet: HTMLElement[], tiles: HTMLCanvasElement[]) {
    this.canvas = canvas;
    this.stage = stage;
    this.quiet = quiet;
    this.tiles = tiles;
    for (const tile of tiles) {
      tile.width = TILE_COLUMNS;
      tile.height = TILE_ROWS;
    }
  }

  /** Matches the canvas to its size on the page. Call it when that size changes. */
  resize() {
    const outer = this.canvas.getBoundingClientRect();
    const inner = this.stage.getBoundingClientRect();
    const density = Math.min(window.devicePixelRatio || 1, 2);
    this.width = outer.width;
    this.height = outer.height;
    this.box = { left: inner.left - outer.left, top: inner.top - outer.top, width: inner.width, height: inner.height };
    this.rem = rootSize();
    this.canvas.width = Math.round(outer.width * density);
    this.canvas.height = Math.round(outer.height * density);
    this.canvas.getContext('2d')!.setTransform(density, 0, 0, density, 0, 0);
    this.layOutDots(outer);
  }

  private layOutDots(outer: DOMRect) {
    // On very large screens the dots spread out instead of slowing the page down.
    this.spacing = Math.max(DOT_SPACING_REM * this.rem, Math.sqrt((this.width * this.height) / MOST_DOTS));
    this.columns = Math.ceil(this.width / this.spacing);
    this.rows = Math.ceil(this.height / this.spacing);
    this.strengths = new Float32Array(this.columns * this.rows);
    const stage = this.stage.getBoundingClientRect();
    const quiet = this.quiet.map((element) => element.getBoundingClientRect());
    for (let i = 0; i < this.strengths.length; i++) {
      const x = outer.left + ((i % this.columns) + 0.5) * this.spacing;
      const y = outer.top + (Math.floor(i / this.columns) + 0.5) * this.spacing;
      const away = distanceTo(stage, x, y) / (FADE_REM * this.rem);
      const room = Math.min(1, ...quiet.map((box) => distanceTo(box, x, y) / (QUIET_REM * this.rem)));
      this.strengths[i] = (FAINTEST + (1 - FAINTEST) * Math.exp(-away * away * 3)) * room;
    }
  }

  /** The spot under the pointer, or null when it isn't on the stage. */
  toPoint(clientX: number, clientY: number): Point | null {
    const inner = this.stage.getBoundingClientRect();
    const x = ((clientX - inner.left) / inner.width) * 2 - 1;
    const y = 1 - ((clientY - inner.top) / inner.height) * 2;
    return Math.abs(x) <= MARGIN && Math.abs(y) <= MARGIN ? { x, y } : null;
  }

  private toPixels({ x, y }: Point) {
    return { left: this.box.left + ((x + 1) / 2) * this.box.width, top: this.box.top + ((1 - y) / 2) * this.box.height };
  }

  paint({ network, samples, cursor, brush }: FieldState, colors: FieldColors) {
    const context = this.canvas.getContext('2d')!;
    context.clearRect(0, 0, this.width, this.height);
    this.paintGuesses(context, network, cursor, colors);
    for (const sample of samples) {
      const wrong = network.predict(sample.x, sample.y) >= 0.5 !== Boolean(sample.label);
      this.paintPaw(context, sample, sample.label ? colors.nami : colors.henry, colors, 1, wrong);
    }
    if (cursor) this.paintPaw(context, cursor, brush ? colors.nami : colors.henry, colors, 0.75, false);
  }

  /**
   * A grid of small squares. The color is the network's guess at that spot and the size is how
   * sure it is, so the line it draws between the cats shows up as the place where they vanish.
   */
  private paintGuesses(context: CanvasRenderingContext2D, network: Network, cursor: Point | null, colors: FieldColors) {
    const { spacing, columns, rows } = this;
    const { left, top, width, height } = this.box;
    const spotlight = SPOTLIGHT_REM * this.rem;
    const spot = cursor && this.toPixels(cursor);

    // Dots with the same color and strength share one path. That keeps drawing fast.
    const paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    for (let row = 0; row < rows; row++) {
      const y = (row + 0.5) * spacing;
      for (let column = 0; column < columns; column++) {
        const strength = this.strengths[row * columns + column];
        if (strength === 0) continue;
        const x = (column + 0.5) * spacing;
        const guess = network.predict(((x - left) / width) * 2 - 1, 1 - ((y - top) / height) * 2);
        const size = Math.round(spacing * (0.1 + 0.68 * Math.abs(guess - 0.5) * 2) * strength);
        const near = spot !== null && Math.hypot(x - spot.left, y - spot.top) < spotlight;
        const path = paths[(guess >= 0.5 ? 1 : 0) + (near ? 2 : 0)];
        path.rect(Math.round(x - size / 2), Math.round(y - size / 2), size, size);
      }
    }
    paths.forEach((path, i) => {
      context.globalAlpha = i < 2 ? 0.5 : 0.95;
      context.fillStyle = i % 2 ? colors.nami : colors.henry;
      context.fill(path);
    });
    context.globalAlpha = 1;
  }

  private paintPaw(
    context: CanvasRenderingContext2D,
    point: Point,
    color: string,
    colors: FieldColors,
    alpha: number,
    wrong: boolean,
  ) {
    context.save();
    const { left, top } = this.toPixels(point);
    context.translate(Math.round(left), Math.round(top));
    context.globalAlpha = alpha;
    // A patch of page color keeps the print readable over the dots.
    context.fillStyle = colors.page;
    const half = 6.5 * PAW_PIXEL;
    context.fillRect(-half, -half, half * 2, half * 2);
    if (wrong) {
      context.strokeStyle = colors.text;
      context.lineWidth = 2;
      context.strokeRect(-half, -half, half * 2, half * 2);
    }
    context.fillStyle = color;
    context.fill(this.paw);
    context.restore();
  }

  /** Each small picture shows where one neuron votes for Nami and where it votes for Henry. */
  paintNeurons(network: Network, colors: FieldColors) {
    const images = this.tiles.map((tile) => tile.getContext('2d')!.createImageData(TILE_COLUMNS, TILE_ROWS));
    const nami = toRgb(colors.nami);
    const henry = toRgb(colors.henry);
    for (let row = 0; row < TILE_ROWS; row++) {
      for (let column = 0; column < TILE_COLUMNS; column++) {
        network.predict(((column + 0.5) / TILE_COLUMNS) * 2 - 1, 1 - ((row + 0.5) / TILE_ROWS) * 2);
        for (let n = 0; n < NEURONS; n++) {
          const vote = network.vote(n);
          const rgb = vote >= 0 ? nami : henry;
          const at = (row * TILE_COLUMNS + column) * 4;
          images[n].data[at] = rgb[0];
          images[n].data[at + 1] = rgb[1];
          images[n].data[at + 2] = rgb[2];
          images[n].data[at + 3] = Math.min(Math.abs(vote) / 5, 1) * 160;
        }
      }
    }
    this.tiles.forEach((tile, n) => tile.getContext('2d')!.putImageData(images[n], 0, 0));
  }
}
