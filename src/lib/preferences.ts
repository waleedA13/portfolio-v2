import { createSignal } from './event.ts';

export type Theme = 'dark' | 'light';

// Every visit starts dark and moving. A choice lasts until the tab is closed, so it follows along from page to page.
// Private browsing can block storage. The site still works, it just forgets.
function read(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* nothing to do */
  }
}

const themeChanged = createSignal<Theme>();
const pausedChanged = createSignal<boolean>();
const calmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

export const preferences = {
  get theme(): Theme {
    return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  },
  setTheme(theme: Theme) {
    document.documentElement.dataset.theme = theme;
    write('theme', theme);
    themeChanged.emit(theme);
  },
  onThemeChange: themeChanged.on,

  /** The visitor's own switch for everything that moves by itself. */
  get paused(): boolean {
    return read('cats') === 'paused';
  },
  setPaused(paused: boolean) {
    write('cats', paused ? 'paused' : 'out');
    pausedChanged.emit(paused);
  },
  onPausedChange: pausedChanged.on,

  /** True when the visitor asked their device for less motion. */
  get calm(): boolean {
    return calmQuery.matches;
  },
};
