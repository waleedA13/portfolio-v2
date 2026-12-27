/** How far a pupil can move, in pixels of the drawing. */
const REACH = { across: 5, down: 1 };

/** Moves both pupils toward the pointer, a little less when it is close. */
export function createWatchingEyes(root: HTMLElement) {
  const pupils = [...root.querySelectorAll<SVGGElement>('[data-pupil]')];

  window.addEventListener(
    'pointermove',
    (event) => {
      for (const pupil of pupils) {
        const box = pupil.ownerSVGElement!.getBoundingClientRect();
        const dx = event.clientX - (box.left + box.width / 2);
        const dy = event.clientY - (box.top + box.height / 2);
        const pull = Math.min(1, Math.hypot(dx, dy) / 160) / (Math.hypot(dx, dy) || 1);
        // Whole pixels only, like everything else in the drawing.
        pupil.style.transform = `translate(${Math.round(dx * pull * REACH.across)}px, ${Math.round(dy * pull * REACH.down)}px)`;
      }
    },
    { passive: true },
  );
}
