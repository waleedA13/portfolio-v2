const NAMES = [
  'sky', 'haze', 'glow', 'dawn', 'hill', 'far', 'middle', 'near', 'edge', 'fog', 'fog-lit',
  'steel', 'steel-lit', 'water', 'ripple', 'light-dim', 'light', 'light-peak', 'lamp', 'warm', 'warning',
] as const;

export type Paint = (typeof NAMES)[number];
export type Palette = Record<Paint, string>;

/** The scene's colors come from the --art names in tokens.css, so each theme brings its own. */
export function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  return Object.fromEntries(NAMES.map((name) => [name, style.getPropertyValue(`--art-${name}`).trim()])) as Palette;
}

/** The light theme shows the same view on a foggy morning. */
export const isMorning = () => document.documentElement.dataset.theme === 'light';
