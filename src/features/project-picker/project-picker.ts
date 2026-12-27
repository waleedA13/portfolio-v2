/**
 * Turns the list of titles into tabs. Arrow keys move between them. The chosen project is kept
 * in the address, so links like /#project-watchtower open it and Back returns to it.
 */
export function createProjectPicker(root: HTMLElement) {
  const tabs = [...root.querySelectorAll<HTMLAnchorElement>('[role="tab"]')];
  const panelOf = (tab: HTMLAnchorElement) => document.getElementById(tab.hash.slice(1))!;
  const tabInAddress = () => tabs.find((tab) => tab.hash === location.hash);
  /** On phones each panel opens under its own title. */
  const isList = () => getComputedStyle(root).display === 'flex';

  function select(tab: HTMLAnchorElement) {
    for (const each of tabs) {
      const chosen = each === tab;
      each.setAttribute('aria-selected', String(chosen));
      each.tabIndex = chosen ? 0 : -1;
      panelOf(each).toggleAttribute('data-selected', chosen);
    }
  }

  function choose(tab: HTMLAnchorElement) {
    const before = tab.getBoundingClientRect().top;
    select(tab);
    history.replaceState(null, '', tab.hash);
    if (isList()) {
      // A panel above may have closed, so first put the title back under the finger.
      window.scrollBy({ top: tab.getBoundingClientRect().top - before, behavior: 'instant' });
      tab.scrollIntoView();
    } else if (panelOf(tab).getBoundingClientRect().top < 0) panelOf(tab).scrollIntoView();
  }

  function openFromAddress() {
    const tab = tabInAddress();
    if (!tab) return;
    select(tab);
    // The other panels have just been hidden, so wait until the page has its new height.
    requestAnimationFrame(() => (isList() ? tab : panelOf(tab)).scrollIntoView({ behavior: 'instant' }));
  }

  tabs.forEach((tab, i) => {
    const panel = panelOf(tab);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    tab.style.order = String(i * 2);
    panel.style.order = String(i * 2 + 1);
    tab.addEventListener('click', (event) => {
      event.preventDefault();
      choose(tab);
    });
  });

  root.addEventListener('keydown', (event) => {
    const at = tabs.indexOf(event.target as HTMLAnchorElement);
    if (at < 0) return;
    const goTo = { ArrowDown: at + 1, ArrowRight: at + 1, ArrowUp: at - 1, ArrowLeft: at - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (goTo === undefined) return;
    event.preventDefault();
    const tab = tabs[(goTo + tabs.length) % tabs.length];
    choose(tab);
    tab.focus({ preventScroll: true });
  });

  root.toggleAttribute('data-ready', true);
  select(tabInAddress() ?? tabs[0]);
  window.addEventListener('hashchange', openFromAddress);
  // After Back or a reload, the browser returns to where the visitor was.
  const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (visit?.type === 'navigate') openFromAddress();
}
