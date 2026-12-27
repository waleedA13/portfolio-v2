// What every page shares: the scene behind it, the cat tree, the theme switch and the contact panel.
import { createBayScene } from '../features/bay-scene/bay-scene.ts';
import { createCatTree } from '../features/cats/cat-tree.ts';
import { nami } from '../features/cats/nami.ts';
import { createWatchingEyes } from '../features/watching-eyes/watching-eyes.ts';
import { createAnimationClock } from '../lib/animation-clock.ts';
import { preferences } from '../lib/preferences.ts';
import { watchSections } from './sections.ts';

const find = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
/** True when nothing should move on its own. */
export const isStill = () => preferences.calm || preferences.paused;

export const clock = createAnimationClock();
const treeElement = find('[data-cat-tree]');
export const scene = createBayScene(find<HTMLCanvasElement>('[data-bay-scene]'), {
  clock,
  still: isStill(),
  // Beside the cat tree, the bridge's tower stands half behind the boards, clear of the words.
  nearTower() {
    if (getComputedStyle(treeElement).position !== 'fixed') return null;
    return treeElement.getBoundingClientRect().right;
  },
});

// Hidden until now, because without JavaScript nothing moves. This comes before the cat, which needs the boards in place.
const motionToggles = document.querySelectorAll<HTMLButtonElement>('[data-motion-toggle]');
function showMotion() {
  for (const toggle of motionToggles) toggle.querySelector('[data-motion-label]')!.textContent = preferences.paused ? 'Start motion' : 'Pause motion';
  document.documentElement.toggleAttribute('data-still', preferences.paused);
}
for (const toggle of motionToggles) {
  toggle.hidden = preferences.calm;
  toggle.addEventListener('click', () => preferences.setPaused(!preferences.paused));
}
showMotion();

const start = treeElement.querySelector<HTMLElement>('[aria-current]')?.dataset.perch ?? 'home';
export const cat = createCatTree(treeElement, { cat: nami, clock, still: isStill(), start });

createWatchingEyes(find('[data-watching-eyes]'));

const themeToggle = find('[data-theme-toggle]');
themeToggle.addEventListener('click', () => preferences.setTheme(preferences.theme === 'dark' ? 'light' : 'dark'));
preferences.onThemeChange(scene.refreshColors);

preferences.onPausedChange(() => {
  scene.setStill(isStill());
  cat.setStill(isStill());
  showMotion();
});

// Away from the home page there is only reading to do, until the last screen.
if (!document.getElementById('top')) watchSections(['main', 'contact'], (id) => scene.setResting(id === 'main'));
