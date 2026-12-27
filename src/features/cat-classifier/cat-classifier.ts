import type { AnimationClock } from '../../lib/animation-clock.ts';
import { createSignal } from '../../lib/event.ts';
import { watchVisibility } from '../../lib/visibility.ts';
import { makeDataset, type DatasetName } from './datasets.ts';
import { FieldPainter, type FieldColors, type Point } from './field-painter.ts';
import { Network, type Sample } from './network.ts';

const STEPS_PER_SECOND = 90;
/** How long it keeps learning after something changes. */
const STEPS_PER_RUN = 1400;
const STEPS_BETWEEN_SCORES = 27;
/** After a neuron goes off nothing is learning, but the damage should still show up in the scores. */
const SCORES_AFTER_MUTE = 14;
const SECONDS_BETWEEN_SCORES = 0.3;
/** When nothing should move, this many steps fit in a frame and the page stays quick, even on a slow phone. */
const STILL_STEPS_PER_FRAME = 90;
const MOST_PRINTS = 160;
const KEYBOARD_STEP = 0.08;

interface Options {
  clock: AnimationClock;
  /** True while only results should show, without the learning in between. */
  isStill: () => boolean;
}

export type CatName = 'henry' | 'nami';

export function createCatClassifier(root: HTMLElement, { clock, isStill }: Options) {
  const find = <T extends Element>(selector: string) => root.querySelector<T>(selector)!;
  const canvas = find<HTMLCanvasElement>('[data-field]');
  const status = find<HTMLElement>('[data-status]');
  const guessText = find<HTMLElement>('[data-guess]');
  const spoken = find<HTMLElement>('[data-spoken]');
  const trainButton = find<HTMLButtonElement>('[data-train]');
  const neuronButtons = [...root.querySelectorAll<HTMLButtonElement>('[data-neuron]')];
  const stage = find<HTMLElement>('[data-stage]');
  const scoreBars = [...find('[data-scores]').children] as HTMLElement[];
  const painter = new FieldPainter(canvas, stage, [...root.querySelectorAll<HTMLElement>('[data-quiet]')], neuronButtons.map((button) => button.querySelector('canvas')!));

  const printed = createSignal<CatName>();
  const muted = createSignal<{ wrong: number }>();
  const scored = createSignal<number>();
  const recentScores: number[] = [];
  let untilScore = 0;
  let scoresLeft = 0;

  let seed = 1;
  let network = new Network(seed);
  let dataset: DatasetName = 'yarn';
  let samples: Sample[] = makeDataset(dataset);
  let brush: 0 | 1 = 1;
  let cursor: Point | null = null;
  let colors = readColors();
  let stepsLeft = 0;
  let stepsOwed = 0;
  let onScreen = false;
  let needsPaint = true;
  let stopFrames: (() => void) | null = null;
  let speakTimer = 0;

  function readColors(): FieldColors {
    const style = getComputedStyle(root);
    const color = (name: string) => style.getPropertyValue(`--color-${name}`).trim();
    return { page: color('page'), text: color('text'), henry: color('henry'), nami: color('nami') };
  }

  const countWrong = () => samples.filter((s) => network.predict(s.x, s.y) >= 0.5 !== Boolean(s.label)).length;

  function paint() {
    painter.paint({ network, samples, cursor, brush }, colors);
    painter.paintNeurons(network, colors);
    showText();
  }

  function showText() {
    const wrong = countWrong();
    const off = neuronButtons.filter((_, n) => network.isMuted(n)).length;
    const score = samples.length ? `${wrong} of ${samples.length} prints wrong` : 'No prints yet';
    status.textContent =
      stepsLeft > 0 ? `Learning, step ${network.steps}. ${score}.` : `${score}${off ? ` with ${off} of 8 neurons off` : ''}.`;
    trainButton.textContent = stepsLeft > 0 ? 'Pause' : 'Train';

    // Predicting at the cursor last leaves the neurons' votes set for that spot.
    const chance = cursor ? network.predict(cursor.x, cursor.y) : 0.5;
    guessText.textContent = cursor
      ? `Here it says ${chance >= 0.5 ? 'Nami' : 'Henry'}, ${Math.round(Math.max(chance, 1 - chance) * 100)}% sure.`
      : '';
    neuronButtons.forEach((button, n) => {
      const vote = cursor ? network.vote(n) : 0;
      button.style.setProperty('--vote', String(Math.min(Math.abs(vote) / 3, 1)));
      button.dataset.votes = vote >= 0 ? 'nami' : 'henry';
    });
  }

  /** From 0 (no better than guessing) to 1 (sure and right about every print). */
  function measure(): number {
    if (!samples.length) return 0;
    const right = samples.reduce((sum, { x, y, label }) => {
      const chance = network.predict(x, y);
      return sum + (label ? chance : 1 - chance);
    }, 0);
    return Math.max(0, (right / samples.length) * 2 - 1);
  }

  /** Adds the current score to the little chart and tells the bridge. */
  function shareScore() {
    const score = measure();
    recentScores.unshift(score);
    recentScores.length = Math.min(recentScores.length, scoreBars.length);
    scoreBars.forEach((bar, i) => bar.style.setProperty('--score', String(recentScores[i] ?? 0)));
    scored.emit(score);
  }

  function trainFor(seconds: number) {
    const still = isStill();
    stepsOwed += still ? STILL_STEPS_PER_FRAME : seconds * STEPS_PER_SECOND;
    for (; stepsOwed >= 1 && stepsLeft > 0; stepsOwed--, stepsLeft--) {
      if (stepsLeft % STEPS_BETWEEN_SCORES === 0) shareScore();
      network.train(samples);
    }
    if (stepsLeft === 0) shareScore();
    needsPaint = !still || stepsLeft === 0;
  }

  function onFrame(seconds: number) {
    if (stepsLeft > 0) trainFor(seconds);
    else if (scoresLeft > 0 && (untilScore -= seconds) <= 0) {
      untilScore = SECONDS_BETWEEN_SCORES;
      scoresLeft--;
      shareScore();
    }
    if (needsPaint && onScreen) {
      needsPaint = false;
      paint();
    } else if (stepsLeft === 0 && scoresLeft === 0) {
      stopFrames?.();
      stopFrames = null;
    }
  }

  function wake() {
    needsPaint = true;
    // Learning goes on out of sight, because the bridge shows it. Only drawing waits.
    if ((onScreen || stepsLeft > 0 || scoresLeft > 0) && !stopFrames) stopFrames = clock.subscribe(onFrame);
  }

  function learn() {
    stepsLeft = STEPS_PER_RUN;
    scoresLeft = 0;
    wake();
  }

  function startOver() {
    network = new Network(++seed);
    samples = makeDataset(dataset);
    for (const button of neuronButtons) button.setAttribute('aria-checked', 'true');
    learn();
  }

  function addPrint(point: Point) {
    if (samples.length >= MOST_PRINTS) samples.shift();
    samples.push({ ...point, label: brush });
    printed.emit(brush ? 'nami' : 'henry');
    learn();
  }

  /** Screen readers hear the result once things settle, not on every move. */
  function speakSoon() {
    clearTimeout(speakTimer);
    speakTimer = window.setTimeout(() => (spoken.textContent = `${guessText.textContent} ${status.textContent}`), 500);
  }

  function moveCursor(point: Point | null) {
    if (!point && !cursor) return;
    cursor = point;
    // On the stage, the print you're about to add takes the pointer's place.
    canvas.toggleAttribute('data-aiming', point !== null);
    wake();
  }

  function onKey(event: KeyboardEvent) {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, 1],
      ArrowDown: [0, -1],
    };
    const from = cursor ?? { x: 0, y: 0 };
    if (moves[event.key]) {
      const [dx, dy] = moves[event.key];
      const clamp = (value: number) => Math.max(-0.96, Math.min(0.96, value));
      moveCursor({ x: clamp(from.x + dx * KEYBOARD_STEP), y: clamp(from.y + dy * KEYBOARD_STEP) });
    } else if (event.key === 'Enter' || event.key === ' ') {
      addPrint(from);
    } else {
      return;
    }
    event.preventDefault();
    speakSoon();
  }

  function stop() {
    stepsLeft = 0;
    wake();
  }

  canvas.addEventListener('pointermove', (e) => moveCursor(painter.toPoint(e.clientX, e.clientY)));
  canvas.addEventListener('pointerleave', () => moveCursor(null));
  canvas.addEventListener('click', (e) => {
    const point = painter.toPoint(e.clientX, e.clientY);
    if (point) addPrint(point);
  });
  canvas.addEventListener('keydown', onKey);
  canvas.addEventListener('focus', () => canvas.matches(':focus-visible') && moveCursor({ x: 0, y: 0 }));
  canvas.addEventListener('blur', () => moveCursor(null));
  root.addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.name === 'brush') brush = input.value === 'nami' ? 1 : 0;
    if (input.name === 'dataset') {
      dataset = input.value as DatasetName;
      startOver();
    }
  });
  trainButton.addEventListener('click', () => (stepsLeft > 0 ? stop() : learn()));
  find('[data-start-over]').addEventListener('click', startOver);
  neuronButtons.forEach((button, n) =>
    button.addEventListener('click', () => {
      const off = !network.isMuted(n);
      network.setMuted(n, off);
      button.setAttribute('aria-checked', String(!off));
      // Stop learning, so the damage stays visible until the visitor asks for more training.
      stop();
      scoresLeft = SCORES_AFTER_MUTE;
      if (off) muted.emit({ wrong: countWrong() });
      speakSoon();
    }),
  );

  function resize() {
    painter.resize();
    paint();
  }
  // Drawing changes sizes too, so it waits for the browser to finish measuring.
  const resizer = new ResizeObserver(() => requestAnimationFrame(resize));
  resizer.observe(canvas);
  resizer.observe(stage);
  // Text changes width when the real fonts arrive, and the dots make room for it.
  document.fonts.ready.then(resize);
  // A thin strip at the edge of the screen isn't worth drawing.
  watchVisibility(
    canvas,
    (visible) => {
      onScreen = visible;
      if (visible) wake();
    },
    { rootMargin: '-10% 0px' },
  );
  learn();

  return {
    onPrint: printed.on,
    onMute: muted.on,
    /** How well it is doing, a few times a second while something is changing. New listeners first hear the scores so far. */
    onScore(listener: (score: number) => void) {
      for (const score of [...recentScores].reverse()) listener(score);
      return scored.on(listener);
    },
    /** Call after the theme changes. */
    refreshColors() {
      colors = readColors();
      wake();
    },
  };
}
