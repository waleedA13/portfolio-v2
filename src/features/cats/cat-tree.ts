import './cats.css';
import type { AnimationClock } from '../../lib/animation-clock.ts';
import { Cat } from './cat.ts';
import { jumpSpot, stopsBetween, type Spot } from './route.ts';
import type { CatDefinition } from './sprite-sheet.ts';

interface Options {
  cat: CatDefinition;
  clock: AnimationClock;
  /** No jumps or tail flicks. The cat is simply where it should be. */
  still: boolean;
  /** The perch to start on. */
  start: string;
}

const JUMP_SECONDS = 0.42;
/** With a long way to go, the cat hurries. */
const HURRIED_JUMP_SECONDS = 0.26;
const REST_BETWEEN_JUMPS = 0.06;
const TALK_SECONDS = 3.5;
/** On phones the cat sits on a board at least this long, even with words behind it. */
const VISIT_SECONDS = 1.8;
/** Two perches this close in height are one shelf, so the cat walks. */
const LEVEL_PIXELS = 6;
const WALK_WITHIN_SECONDS = 1.1;

/** Keeps a cat on the perch that matches what the visitor is reading. */
export function createCatTree(root: HTMLElement, { cat: definition, clock, still, start }: Options) {
  const all = [...root.querySelectorAll<HTMLElement>('[data-perch]')];
  const cat = new Cat(definition);
  const indexOf = (name: string) => all.findIndex((perch) => perch.dataset.perch === name);
  let at = Math.max(0, indexOf(start));
  let wanted = at;
  let jump: { from: Spot; to: Spot; target: number; share: number } | null = null;
  /** Between two boards on the shelf. Turning back halfway still means walking. */
  let walking = false;
  let rest = 0;
  let talkLeft = 0;
  let board = start;
  /** Words on the first screen. On phones the cat may stay in view as long as it doesn't cover them. */
  let words: Element[] = [];
  let visitLeft = 0;

  /** On phones the tree is a single shelf along the bottom. */
  const isShelf = () => getComputedStyle(root).position !== 'fixed';

  /** In a low window there is no room above the highest perch. */
  function reachable(perch: HTMLElement) {
    if (isShelf()) return perch.closest('nav') !== null;
    return perch.getBoundingClientRect().top >= cat.element.offsetHeight;
  }

  function nearest(index: number): number {
    // The name and the switches are not on the shelf. The cat starts on its first board instead.
    if (isShelf() && !reachable(all[index])) return all.findIndex(reachable);
    for (let away = 0; away < all.length; away++) {
      for (const i of [index - away, index + away]) if (all[i] && reachable(all[i])) return i;
    }
    return index;
  }

  function spotOn(index: number): Spot {
    const box = all[index].getBoundingClientRect();
    const half = cat.element.offsetWidth / 2;
    // The outer end of a board has the most room above it.
    const side = isShelf() ? 'middle' : all[index].dataset.side;
    const x = side === 'left' ? box.left + half * 0.75 : side === 'right' ? box.right - half * 0.75 : box.left + box.width / 2;
    return { x: Math.max(half * 0.8, Math.min(window.innerWidth - half * 0.8, x)), y: isShelf() ? 0 : box.top + 1 };
  }

  function settle() {
    jump = null;
    walking = false;
    at = nearest(at);
    wanted = nearest(isShelf() ? wanted : indexOf(board));
    if (still) {
      visitLeft = 0;
      at = wanted;
    }
    const { x, y } = spotOn(at);
    cat.place(x, y);
    cat.sit(0, true);
  }

  function onResize() {
    // Phones do this whenever the browser's bars slide away, and that must not undo a walk.
    if (!(walking && isShelf())) settle();
  }

  function face(to: Spot) {
    if (Math.abs(to.x - cat.x) > 2) cat.facing = to.x > cat.x ? 'right' : 'left';
  }

  function onFrame(seconds: number) {
    if (talkLeft > 0 && (talkLeft -= seconds) <= 0) {
      cat.hush();
      hideOrShow();
    }
    if (still) return;
    if (jump) {
      jump.share = Math.min(1, jump.share + seconds / (Math.abs(wanted - at) > 2 ? HURRIED_JUMP_SECONDS : JUMP_SECONDS));
      const { x, y } = jumpSpot(jump.from, jump.to, jump.share, cat.element.offsetHeight * 0.3);
      cat.place(x, y);
      cat.leap(jump.share);
      if (jump.share === 1) {
        at = jump.target;
        jump = null;
        rest = REST_BETWEEN_JUMPS;
      }
      return;
    }
    if ((at === wanted && !walking) || rest > 0) {
      rest -= seconds;
      if (at === wanted && visitLeft > 0 && (visitLeft -= seconds) <= 0) hideOrShow();
      return cat.sit(seconds);
    }
    const goal = spotOn(wanted);
    if (Math.abs(goal.y - cat.y) < LEVEL_PIXELS) return walkTo(goal, seconds);
    const next = stopsBetween(at, wanted).find((index) => reachable(all[index])) ?? wanted;
    const to = spotOn(next);
    face(to);
    jump = { from: { x: cat.x, y: cat.y }, to, target: next, share: 0 };
  }

  function walkTo(goal: Spot, seconds: number) {
    walking = true;
    face(goal);
    const { strideInWidths, walkFramesPerSecond, walk } = definition;
    const usual = (cat.element.offsetWidth * strideInWidths * walkFramesPerSecond) / walk.right.frames;
    const left = Math.abs(goal.x - cat.x);
    cat.walk(seconds, Math.max(1.4, Math.min(4, left / usual / WALK_WITHIN_SECONDS)));
    const passed = cat.facing === 'right' ? cat.x >= goal.x : cat.x <= goal.x;
    if (passed || left < 2) {
      cat.place(goal.x, goal.y);
      at = wanted;
      walking = false;
    }
  }

  /** Without a line, the cat picks its next one. */
  function react(line?: string) {
    talkLeft = TALK_SECONDS;
    if (line) cat.say(line);
    else cat.sayNext();
    hideOrShow();
    if (still) cat.sit(0, true);
  }

  /** A cat must never get in the way of a link. If one is under the pointer, it gets the click. */
  function onClick({ detail, clientX, clientY }: MouseEvent) {
    const under = detail > 0 ? document.elementsFromPoint(clientX, clientY).filter((element) => !cat.element.contains(element)) : [];
    const pressable = under[0]?.closest<HTMLElement>('a, button, input, label');
    if (pressable) pressable.click();
    else react();
  }

  /** Whether a cat sitting on its board would cover none of the words. The drawing is smaller than its box. */
  function isClear() {
    const { x } = spotOn(wanted);
    const { offsetWidth: width, offsetHeight: height } = cat.element;
    const shelf = all[wanted].getBoundingClientRect().top;
    return words.every((element) => {
      const box = element.getBoundingClientRect();
      return box.right < x - width * 0.3 || box.left > x + width * 0.3 || box.bottom < shelf - height * 0.8 || box.top > shelf;
    });
  }

  /** Down the page there are words everywhere, so on phones the cat only comes up to visit a board or say something. */
  function hideOrShow() {
    const mayStay = talkLeft > 0 || visitLeft > 0 || (words.length > 0 && (!isShelf() || isClear()));
    cat.element.toggleAttribute('data-hiding', !mayStay);
  }

  cat.element.addEventListener('click', onClick);
  root.append(cat.element);
  settle();
  hideOrShow();
  window.addEventListener('resize', onResize);
  window.addEventListener('scroll', () => words.length > 0 && hideOrShow(), { passive: true });
  clock.subscribe(onFrame);

  return {
    react,
    /** Sends the cat to a perch by name. On phones it ducks afterwards, unless `around` lists the words there and it covers none. */
    goTo(name: string, around: Element[] = []) {
      const index = indexOf(name);
      if (index < 0) return;
      words = around;
      // The name and the contact part have no board on the shelf, so the cat stays where it is.
      if (!(isShelf() && !reachable(all[index]) && reachable(all[wanted]))) wanted = nearest(index);
      if (name !== board) visitLeft = VISIT_SECONDS;
      board = name;
      if (still) settle();
      hideOrShow();
    },
    setStill(value: boolean) {
      still = value;
      settle();
    },
  };
}

export type CatTree = ReturnType<typeof createCatTree>;
