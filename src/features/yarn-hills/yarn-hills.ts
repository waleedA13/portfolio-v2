import type { AnimationClock } from '../../lib/animation-clock.ts';
import { BUMP_WIDTH, endingAt, heightAt, Yarn, type Bump, type Ending, type Spot } from './hills.ts';

const SHADES = 7;
/** The part of each step where its pixels mix with the next one up. */
const MIXED = 0.3;
const LOWEST = -0.95;
const HIGHEST = 1.25;
const BUMP_HEIGHT = 0.45;
const STEPS_PER_SECOND = 70;
const MOST_YARN = 6;
/** The second click of a double click on the reset button lands on the hills behind it. */
const AFTER_RESET_MS = 400;

/** A ball of yarn. The dark strands turn as it rolls. */
const BALL = ['  ooooo  ', ' oo-ooo- ', 'ooo-oo-oo', 'oo-oo-ooo', 'oo-oo-ooo', 'oo-oo-ooo', 'ooo-oo-oo', ' ooo-oo- ', '  ooooo  '];
const TURNED = BALL.map((_, x) => BALL.map((row) => row[x]).join(''));

const MESSAGES: Record<Ending, (steps: number) => string> = {
  lowest: (steps) => `Found the lowest point in ${steps} steps. Good yarn.`,
  dip: (steps) => `Stopped after ${steps} steps in a dip that isn't the lowest one. Models get stuck like this too.`,
  flat: (steps) => `Stopped after ${steps} steps because the ground is flat here. With no slope to follow, there's nothing to learn from.`,
  edge: (steps) => `Rolled off the map after ${steps} steps. The hills go on, my drawing doesn't.`,
};

interface Options {
  clock: AnimationClock;
  /** True while only results should show, without the rolling in between. */
  isStill: () => boolean;
}

const toRgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

/** Hills that rise under the cursor. A click drops a ball of yarn that rolls down them. */
export function createYarnHills(root: HTMLElement, { clock, isStill }: Options) {
  const canvas = root.querySelector<HTMLCanvasElement>('canvas')!;
  const dropButton = root.querySelector<HTMLButtonElement>('[data-drop]')!;
  const resetButton = root.querySelector<HTMLButtonElement>('[data-reset]')!;
  const result = root.querySelector<HTMLElement>('[data-result]')!;
  const context = canvas.getContext('2d')!;
  const bump: Bump = { x: 0.7, y: 0.5, height: 0 };
  let pointer: Spot | null = null;
  let balls: { yarn: Yarn; rolling: boolean }[] = [];
  let image = context.createImageData(1, 1);
  let heights = new Float32Array(0);
  let stepsOwed = 0;
  let clearedAt = -AFTER_RESET_MS;
  let stopFrames: (() => void) | null = null;

  /** The hills use the same pixels as the scene behind the page. */
  function resize() {
    const pixel = Number(getComputedStyle(root).getPropertyValue('--art-pixel')) || 3;
    const { width, height } = root.getBoundingClientRect();
    canvas.width = Math.ceil(width / pixel);
    canvas.height = Math.ceil(height / pixel);
    canvas.style.width = `${canvas.width * pixel}px`;
    canvas.style.height = `${canvas.height * pixel}px`;
    image = context.createImageData(canvas.width, canvas.height);
    heights = Float32Array.from({ length: canvas.width * canvas.height }, (_, i) =>
      heightAt((i % canvas.width) / canvas.width, Math.floor(i / canvas.width) / canvas.height),
    );
    paint();
  }

  function paint() {
    const style = getComputedStyle(root);
    const color = (name: string) => style.getPropertyValue(`--color-${name}`).trim();
    paintGround(toRgb(color('low')), toRgb(color('high')));
    for (const { yarn } of balls) {
      context.fillStyle = color('henry');
      for (const { x, y } of yarn.path) context.fillRect(Math.round(x * canvas.width), Math.round(y * canvas.height), 1, 1);
    }
    for (const { yarn } of balls) paintBall(yarn, color('henry'), color('page'));
  }

  /** Higher ground is lighter, in steps. Along each edge the pixels of two steps take turns, like in old games. */
  function paintGround(low: number[], high: number[]) {
    const { width, height } = canvas;
    const shades = Array.from({ length: SHADES + 1 }, (_, i) => low.map((value, c) => value + ((high[c] - value) * i) / SHADES));
    const bell = (from: number, length: number) =>
      Float32Array.from({ length }, (_, i) => Math.exp(-((i / length - from) ** 2) / (2 * BUMP_WIDTH ** 2)));
    const across = bell(bump.x, width);
    const down = bell(bump.y, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const at = y * width + x;
        const tall = heights[at] + bump.height * across[x] * down[y];
        const level = ((tall - LOWEST) / (HIGHEST - LOWEST)) * SHADES + ((x + y) % 2) * MIXED;
        const shade = shades[Math.max(0, Math.min(SHADES, Math.floor(level)))];
        image.data[at * 4] = shade[0];
        image.data[at * 4 + 1] = shade[1];
        image.data[at * 4 + 2] = shade[2];
        image.data[at * 4 + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);
  }

  function paintBall({ at, steps }: Yarn, yarnColor: string, strandColor: string) {
    const left = Math.round(at.x * canvas.width) - 4;
    const top = Math.round(at.y * canvas.height) - 4;
    (Math.floor(steps / 9) % 2 ? TURNED : BALL).forEach((row, y) =>
      [...row].forEach((mark, x) => {
        if (mark === ' ') return;
        context.fillStyle = mark === 'o' ? yarnColor : strandColor;
        context.fillRect(left + x, top + y, 1, 1);
      }),
    );
  }

  function onFrame(seconds: number) {
    const wanted = pointer ? BUMP_HEIGHT : 0;
    const follow = 1 - Math.exp(-9 * seconds);
    if (pointer) {
      bump.x += (pointer.x - bump.x) * follow;
      bump.y += (pointer.y - bump.y) * follow;
    }
    bump.height += (wanted - bump.height) * follow;

    stepsOwed += seconds * STEPS_PER_SECOND;
    const steps = Math.floor(stepsOwed);
    stepsOwed -= steps;
    for (const ball of balls) {
      if (!ball.rolling) continue;
      for (let i = 0; i < steps && ball.rolling; i++) ball.rolling = ball.yarn.step(bump);
      if (!ball.rolling && ball === balls[balls.length - 1]) describe(ball.yarn);
    }
    paint();

    const settled = Math.abs(wanted - bump.height) < 0.002 && !balls.some((ball) => ball.rolling);
    const still = !pointer || Math.hypot(pointer.x - bump.x, pointer.y - bump.y) < 0.001;
    if (settled && still) {
      stopFrames?.();
      stopFrames = null;
    }
  }

  const wake = () => (stopFrames ??= clock.subscribe(onFrame));
  const describe = (yarn: Yarn) => (result.textContent = MESSAGES[endingAt(yarn.at, bump)](yarn.steps));

  function drop(spot: Spot) {
    const yarn = new Yarn(spot);
    const still = isStill();
    balls = [...balls, { yarn, rolling: !still }].slice(-MOST_YARN);
    if (still) {
      while (yarn.step(bump));
      describe(yarn);
    }
    resetButton.hidden = false;
    wake();
  }

  /** Clears the hills, so the words on them are easy to read again. */
  function reset(event: MouseEvent) {
    clearedAt = event.timeStamp;
    balls = [];
    result.textContent = '';
    dropButton.focus({ preventScroll: true });
    resetButton.hidden = true;
    paint();
  }

  const toSpot = (event: MouseEvent): Spot => {
    const box = root.getBoundingClientRect();
    return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
  };

  root.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || isStill()) return;
    pointer = toSpot(event);
    wake();
  });
  root.addEventListener('pointerleave', () => {
    pointer = null;
    wake();
  });
  root.addEventListener('click', (event) => {
    const target = event.target as Element;
    // The words are part of the hills too, unless someone is selecting them to copy.
    const selecting = target !== canvas && !getSelection()?.isCollapsed;
    const justCleared = event.timeStamp - clearedAt < AFTER_RESET_MS;
    if (!selecting && !justCleared && !target.closest('button, a')) drop(toSpot(event));
  });
  // The button drops it somewhere on the open side, where the text doesn't cover it.
  dropButton.addEventListener('click', () => drop({ x: 0.55 + Math.random() * 0.4, y: 0.08 + Math.random() * 0.8 }));
  resetButton.addEventListener('click', reset);
  new ResizeObserver(resize).observe(root);

  /** Call `refreshColors` after the theme changes. */
  return { refreshColors: paint };
}
