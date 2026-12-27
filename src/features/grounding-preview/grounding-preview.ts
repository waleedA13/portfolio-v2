import { ground, ignoredWords, keepOnTable, TABLE_CENTER, type Grounding, type Position } from './regex-grounder.ts';

/** Measured in the study, on 20 orders of each kind. The page for this project has the full table. */
const RESULTS: Record<Grounding['kind'], string> = {
  coordinates: 'In our tests, both the regex and Gemini got all 20 orders like this right.',
  region: 'In our tests, both the regex and Gemini got all 20 orders like this right.',
  offset: 'In our tests, the regex got all 20 orders like this right. Gemini got 40 to 65% of them.',
};
const UNREADABLE =
  "No rule fits, so the regex can't read that one. For orders that point at another object, it scored 0% in our tests. Gemini scored 0 to 5% within 5 cm, and 100% within 8 cm.";

/** Seen from above, in centimeters from the table's center. Away from the robot is up. */
const toScreen = ({ x, y }: Position) => ({ left: (TABLE_CENTER.y - y) * 100, top: (TABLE_CENTER.x - x) * 100 });

export function createGroundingPreview(root: HTMLElement) {
  const find = <T extends Element>(selector: string) => root.querySelector<T>(selector)!;
  const form = find<HTMLFormElement>('form');
  const input = find<HTMLInputElement>('input');
  const block = find<SVGGElement>('[data-block]');
  const target = find<SVGGElement>('[data-target]');
  const result = find<HTMLElement>('[data-result]');
  let position = TABLE_CENTER;

  function move(element: SVGGElement, to: Position, limit = Infinity) {
    const { left, top } = toScreen(to);
    const clamp = (value: number, most: number) => Math.max(-most, Math.min(most, value));
    element.style.transform = `translate(${clamp(left, limit)}px, ${clamp(top, Math.min(limit, 19))}px)`;
  }

  function push(instruction: string) {
    const grounding = ground(instruction, position);
    target.toggleAttribute('data-shown', Boolean(grounding));
    if (!grounding) {
      result.textContent = UNREADABLE;
      return;
    }
    const reached = keepOnTable(grounding.target);
    const offTable = reached.x !== grounding.target.x || reached.y !== grounding.target.y;
    // Far targets are drawn at the edge of the picture.
    move(target, grounding.target, 32);
    move(block, reached);
    position = reached;
    const ignored = ignoredWords(instruction, grounding).join(' ');
    result.textContent =
      `Matched "${grounding.matched}"${ignored && ` and skipped "${ignored}"`}. ` +
      (offTable ? "That's off the table, so the block stops at the edge. " : '') +
      (ignored ? "If those words mattered, it went to the wrong place without knowing. That's the trouble with fixed rules." : RESULTS[grounding.kind]);
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (input.value.trim()) push(input.value);
  });
  root.addEventListener('click', (event) => {
    const example = (event.target as Element).closest<HTMLElement>('[data-example]');
    if (!example) return;
    input.value = example.textContent!.trim();
    push(input.value);
  });
}
