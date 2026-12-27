import type { AnimationClock } from '../../lib/animation-clock.ts';
import { BayPainter } from './painter.ts';
import { isMorning, readPalette } from './palette.ts';

const TICKS_PER_SECOND = 8;
/** An art pixel is a whole number of screen pixels, so every edge stays sharp. */
const ART_HEIGHT = 285;
const LEAST_ART_WIDTH = 170;
const MOST_SCORES = 60;
/** Where the closest tower stands when nothing else is asked for, in art pixels. */
const NEAR_TOWER = 22;
/** What the bridge shows before any network has reported: a quiet, half-lit pattern. */
const RESTING_SCORES = Array.from({ length: MOST_SCORES }, (_, i) => 0.42 + 0.3 * Math.sin(i / 4.2) * Math.cos(i / 9));

interface Options {
  clock: AnimationClock;
  still: boolean;
  /** Where the closest bridge tower should stand, in screen pixels, or null for the usual place. */
  nearTower?: () => number | null;
}

export function createBayScene(canvas: HTMLCanvasElement, { clock, still, nearTower }: Options) {
  const painter = new BayPainter(canvas, readPalette());
  painter.usePalette(readPalette(), isMorning());
  let scores: number[] = [];
  let pointer: { x: number; y: number } | null = null;
  let pixel = 3;
  let tick = 0;
  let owed = 0;
  let stopFrames: (() => void) | null = null;
  let waiting = false;
  let resting = false;

  function paint() {
    const page = document.documentElement.scrollHeight - window.innerHeight;
    const night = page > 0 ? Math.min(1, Math.max(0, window.scrollY / page)) : 0;
    painter.paint({ tick, night, scores: scores.length ? scores : RESTING_SCORES, pointer });
  }

  /** While nothing moves on its own, the scene still answers to scrolling and new scores. */
  function paintSoon() {
    if ((stopFrames && !resting) || waiting) return;
    waiting = true;
    requestAnimationFrame(() => {
      waiting = false;
      paint();
    });
  }

  function resize() {
    pixel = Math.max(1, Math.round(Math.min(window.innerHeight / ART_HEIGHT, window.innerWidth / LEAST_ART_WIDTH)));
    canvas.width = Math.ceil(window.innerWidth / pixel);
    canvas.height = Math.ceil(canvas.clientHeight / pixel);
    canvas.style.width = `${canvas.width * pixel}px`;
    // Other drawings on the page use this to match the scene's pixels.
    document.documentElement.style.setProperty('--art-pixel', String(pixel));
    const tower = nearTower?.();
    painter.resize(canvas.width, canvas.height, tower ? Math.round(tower / pixel) : NEAR_TOWER);
    paint();
  }

  function onFrame(seconds: number) {
    if (resting) return;
    owed += seconds * TICKS_PER_SECOND;
    if (owed < 1) return;
    tick += Math.floor(owed);
    owed %= 1;
    paint();
  }

  function setStill(value: boolean) {
    stopFrames?.();
    stopFrames = value ? null : clock.subscribe(onFrame);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('scroll', paintSoon, { passive: true });
  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'mouse') pointer = { x: event.clientX / pixel, y: event.clientY / pixel };
    },
    { passive: true },
  );
  resize();
  setStill(still);

  return {
    /** Adds one result, from 0 (bad) to 1 (perfect). It appears next to the closest tower. */
    addScore(score: number) {
      scores = [score, ...scores].slice(0, MOST_SCORES);
      if (!resting) paintSoon();
    },
    setStill,
    /** While someone is reading, the scene only changes when they scroll. */
    setResting(value: boolean) {
      resting = value;
    },
    refreshColors() {
      painter.usePalette(readPalette(), isMorning());
      paint();
    },
  };
}
