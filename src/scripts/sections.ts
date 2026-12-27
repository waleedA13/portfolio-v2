/**
 * Reports which part of the page is being read. A part counts once its top passes a line
 * two fifths of the way down the screen, and the last one always counts at the very bottom.
 */
export function watchSections(ids: string[], onChange: (id: string) => void) {
  const sections = ids.flatMap((id) => document.getElementById(id) ?? []);
  let current = '';
  let waiting = false;

  function check() {
    waiting = false;
    const line = window.innerHeight * 0.4;
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    const passed = sections.filter((section) => section.getBoundingClientRect().top <= line);
    const id = (atBottom ? sections[sections.length - 1] : (passed[passed.length - 1] ?? sections[0])).id;
    if (id !== current) onChange((current = id));
  }
  const checkSoon = () => {
    if (!waiting) requestAnimationFrame(check);
    waiting = true;
  };
  window.addEventListener('scroll', checkSoon, { passive: true });
  window.addEventListener('resize', checkSoon);
  check();
}
