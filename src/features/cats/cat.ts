import { cellPosition, type CatDefinition } from './sprite-sheet.ts';

type Facing = 'left' | 'right';
type Face = keyof CatDefinition['faces'];

/** What a sitting cat does, in seconds. It repeats. She mostly sits still, because people are reading next to her. */
const SITTING: [Face, number][] = [
  ['calm', 4],
  ['blink', 0.2],
  ['calm', 5],
  ['tail', 0.5],
  ['calm', 5],
  ['blink', 0.2],
];
const SITTING_LENGTH = SITTING.reduce((total, [, seconds]) => total + seconds, 0);

function sittingFace(seconds: number): Face {
  let left = seconds % SITTING_LENGTH;
  for (const [face, length] of SITTING) {
    if (left < length) return face;
    left -= length;
  }
  return 'calm';
}

/** One cat on the page: where its paws are, which picture shows, and what it says. */
export class Cat {
  readonly element: HTMLButtonElement;
  readonly definition: CatDefinition;
  facing: Facing = 'right';
  /** The spot between its paws, in pixels from the top left of the window. On a phone's shelf, y is 0. */
  x = 0;
  y = 0;

  private readonly bubble: HTMLSpanElement;
  private walkTime = 0;
  private walkFrame = 0;
  private sitTime = 0;
  private meowLeft = 0;
  private nextLine = 0;

  constructor(definition: CatDefinition) {
    this.definition = definition;
    this.element = document.createElement('button');
    this.element.type = 'button';
    this.element.className = 'cat';
    this.element.setAttribute('aria-label', `Pet ${definition.name}`);
    this.element.style.backgroundImage = `url("${definition.sheet.src}")`;
    this.element.style.backgroundSize = `${definition.sheet.columns * 100}% ${definition.sheet.rows * 100}%`;
    this.bubble = document.createElement('span');
    this.bubble.className = 'cat-says';
    this.bubble.setAttribute('role', 'status');
    const nameTag = document.createElement('span');
    nameTag.className = 'cat-name';
    nameTag.textContent = definition.name;
    // The button's label already says the name out loud.
    nameTag.setAttribute('aria-hidden', 'true');
    this.element.append(nameTag, this.bubble);
  }

  place(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.element.dataset.facing = this.facing;
    // Whole pixels keep the drawing sharp.
    this.element.style.translate = `calc(${Math.round(x)}px - 50%) calc(${Math.round(y)}px - var(--cat-foot, 0%))`;
  }

  /**
   * Takes one step sideways. It moves only when the drawing changes, because gliding
   * between drawings makes planted paws shake.
   */
  walk(seconds: number, speed: number) {
    const { strideInWidths, walkFramesPerSecond, walk } = this.definition;
    const { frames } = walk[this.facing];
    this.walkTime += seconds * speed;
    const frame = Math.floor(this.walkTime * walkFramesPerSecond);
    const step = (this.element.offsetWidth * strideInWidths) / frames;
    this.place(this.x + (frame - this.walkFrame) * step * (this.facing === 'right' ? 1 : -1), this.y);
    this.walkFrame = frame;
    this.showStride(frame);
  }

  /** Mid-jump, the legs go through half a stride. `share` runs from 0 to 1. */
  leap(share: number) {
    this.showStride(Math.floor((share * this.definition.walk[this.facing].frames) / 2));
  }

  private showStride(frame: number) {
    const { walk, sheet } = this.definition;
    const row = walk[this.facing];
    this.sitTime = 0;
    this.element.style.backgroundPosition = cellPosition(sheet, row.row, frame % row.frames);
  }

  sit(seconds: number, still = false) {
    this.sitTime += seconds;
    this.meowLeft = Math.max(0, this.meowLeft - seconds);
    const face = this.meowLeft > 0 ? 'meow' : still ? 'calm' : sittingFace(this.sitTime);
    const { sit, sheet, faces } = this.definition;
    this.element.style.backgroundPosition = cellPosition(sheet, sit[this.facing].row, faces[face]);
  }

  say(text: string) {
    this.meowLeft = 0.7;
    this.bubble.textContent = text;
    // The bubble goes on whichever side has room.
    this.bubble.dataset.side = this.x > window.innerWidth / 2 ? 'left' : 'right';
  }

  sayNext() {
    this.say(this.definition.lines[this.nextLine++ % this.definition.lines.length]);
  }

  hush() {
    this.bubble.textContent = '';
  }
}
