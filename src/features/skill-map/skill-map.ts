const SVG = 'http://www.w3.org/2000/svg';

/** Draws the lines. Pointing previews them, and a click or tap keeps them. */
export function createSkillMap(root: HTMLElement) {
  const svg = root.querySelector('svg')!;
  const skills = [...root.querySelectorAll<HTMLButtonElement>('[data-skill]')];
  const places = [...root.querySelectorAll<HTMLElement>('[data-place]')];
  const placeList = places[0].parentElement!;
  const usedBy = new Map(skills.map((skill) => [skill, skill.dataset.skill!.split(' ').map(Number)]));
  let kept: HTMLElement = skills.find((skill) => skill.getAttribute('aria-pressed') === 'true') ?? skills[0];
  let shown: HTMLElement = kept;

  function pairsFor(item: HTMLElement): [HTMLButtonElement, HTMLElement][] {
    if (usedBy.has(item as HTMLButtonElement)) return usedBy.get(item as HTMLButtonElement)!.map((i) => [item as HTMLButtonElement, places[i]]);
    const index = places.indexOf(item);
    return skills.filter((skill) => usedBy.get(skill)!.includes(index)).map((skill) => [skill, item]);
  }

  function show(item: HTMLElement) {
    shown = item;
    const pairs = pairsFor(item);
    const lit = new Set<HTMLElement>([item, ...pairs.flat()]);
    for (const each of [...skills, ...places]) each.toggleAttribute('data-on', lit.has(each));
    const outer = root.getBoundingClientRect();
    // On phones the places sit below the skills, so there are no lines to draw.
    const sideBySide = placeList.offsetLeft > 0;
    svg.replaceChildren(
      ...(sideBySide ? pairs : []).map(([skill, place]) => {
        const from = skill.getBoundingClientRect();
        const to = place.getBoundingClientRect();
        const line = document.createElementNS(SVG, 'path');
        const [x1, y1] = [from.right - outer.left, from.top + from.height / 2 - outer.top];
        const [x2, y2] = [to.left - outer.left - 8, to.top + to.height / 2 - outer.top];
        const bend = (x2 - x1) / 2;
        line.setAttribute('d', `M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`);
        return line;
      }),
    );
  }

  function keep(skill: HTMLElement) {
    kept = skill;
    for (const each of skills) each.setAttribute('aria-pressed', String(each === kept));
    show(kept);
  }

  for (const item of [...skills, ...places]) {
    item.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && show(item));
    item.addEventListener('pointerleave', () => show(kept));
  }
  for (const skill of skills) {
    skill.addEventListener('click', () => keep(skill));
    skill.addEventListener('focus', () => show(skill));
    skill.addEventListener('blur', () => show(kept));
  }
  new ResizeObserver(() => show(shown)).observe(root);
  keep(kept);
}
