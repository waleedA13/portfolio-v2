// The rule-based baseline from the Talk-to-Robot study, written fresh for the browser.
// Rules and table bounds: github.com/YangLin14/Talk-to-Robot at commit 1437542,
// src/talk_to_robot/baselines/regex_grounder.py and src/talk_to_robot/workspace.py.

/** Meters in the robot's frame: x points away from the robot, y points to its left. */
export interface Position {
  x: number;
  y: number;
}

export type Grounding = { kind: 'coordinates' | 'offset' | 'region'; matched: string; target: Position };

export const TABLE = { xMin: 1.19, xMax: 1.49, yMin: 0.6, yMax: 0.9 };
export const TABLE_CENTER: Position = { x: 1.34, y: 0.75 };

const NUMBER = '(-?\\d+(?:\\.\\d+)?)';
const COORDINATES = new RegExp(`${NUMBER}\\s*,\\s*${NUMBER}`);
const NAMED_COORDINATES = new RegExp(`x\\s*=\\s*${NUMBER}\\s*,?\\s*y\\s*=\\s*${NUMBER}`, 'i');
const OFFSET = new RegExp(
  `${NUMBER}\\s*(cm|centimeters?|centimetres?|m|meters?|metres?)\\s*(?:to\\s+the\\s+)?` +
    '(right|left|forward|backwards?|back|north|south|east|west)\\b',
  'i',
);

const DIRECTIONS: Record<string, Position> = {
  right: { x: 0, y: -1 },
  east: { x: 0, y: -1 },
  left: { x: 0, y: 1 },
  west: { x: 0, y: 1 },
  forward: { x: 1, y: 0 },
  north: { x: 1, y: 0 },
  back: { x: -1, y: 0 },
  backward: { x: -1, y: 0 },
  backwards: { x: -1, y: 0 },
  south: { x: -1, y: 0 },
};

function readCoordinates(text: string): Grounding | null {
  const match = text.match(NAMED_COORDINATES) ?? text.match(COORDINATES);
  if (!match) return null;
  return { kind: 'coordinates', matched: match[0], target: { x: Number(match[1]), y: Number(match[2]) } };
}

function readOffset(text: string, block: Position): Grounding | null {
  const match = text.match(OFFSET);
  if (!match) return null;
  const meters = Number(match[1]) * (match[2].toLowerCase().startsWith('c') ? 0.01 : 1);
  const direction = DIRECTIONS[match[3].toLowerCase()];
  return {
    kind: 'offset',
    matched: match[0],
    target: { x: block.x + meters * direction.x, y: block.y + meters * direction.y },
  };
}

function readRegion(text: string): Grounding | null {
  const words = text.toLowerCase();
  const vertical = ['upper', 'top', 'lower', 'bottom'].find((word) => words.includes(word));
  const horizontal = ['left', 'right'].find((word) => words.includes(word));
  if (vertical && horizontal) {
    const far = vertical === 'upper' || vertical === 'top';
    return {
      kind: 'region',
      matched: `${vertical} ${horizontal}`,
      target: { x: far ? TABLE.xMax : TABLE.xMin, y: horizontal === 'left' ? TABLE.yMax : TABLE.yMin },
    };
  }
  const center = ['center', 'centre', 'middle'].find((word) => words.includes(word));
  return center ? { kind: 'region', matched: center, target: TABLE_CENTER } : null;
}

/** Turns an instruction into a target, or null when no rule fits. */
export function ground(instruction: string, block: Position): Grounding | null {
  return readCoordinates(instruction) ?? readOffset(instruction, block) ?? readRegion(instruction);
}

/** Words that carry no direction, so skipping them loses nothing. */
const FILLER = new Set('a an and at block corner cube i in it its now of on please push move slide put place robot side spot table that the this to toward towards want you'.split(' '));

/** The words in an order that no rule looked at. If there are any, the rules may have missed the point. */
export function ignoredWords(instruction: string, { kind, matched }: Grounding): string[] {
  const text = instruction.toLowerCase();
  const wordsIn = (part: string): string[] => part.match(/[a-z']+|-?\d+(?:\.\d+)?/g) ?? [];
  if (kind !== 'region') return wordsIn(text.replace(matched.toLowerCase(), ' ')).filter((word) => !FILLER.has(word) && word !== 'x' && word !== 'y');
  // Region rules look for letters, not whole words, so "stop" counts as "top".
  const found = new Set(matched.split(' '));
  return wordsIn(text).filter((word) => !FILLER.has(word) && !found.has(word));
}

/** The nearest spot on the table. */
export function keepOnTable({ x, y }: Position): Position {
  return {
    x: Math.min(TABLE.xMax, Math.max(TABLE.xMin, x)),
    y: Math.min(TABLE.yMax, Math.max(TABLE.yMin, y)),
  };
}
