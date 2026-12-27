/** Lights up the bar of the job that is being read. */
export function createWorkTimeline(root: HTMLElement) {
  const bars = new Map([...root.querySelectorAll<HTMLAnchorElement>('.calendar a')].map((bar) => [bar.hash.slice(1), bar]));
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) bars.get(entry.target.id)?.toggleAttribute('data-current', entry.isIntersecting);
    },
    { rootMargin: '-40% 0px -58% 0px' },
  );
  for (const entry of root.querySelectorAll('[data-entry]')) observer.observe(entry);
}
