// The home page's features meet here. None of them know about each other.
import { createCatClassifier } from '../features/cat-classifier/cat-classifier.ts';
import { createSleepingHenry } from '../features/cats/henry.ts';
import { createGroundingPreview } from '../features/grounding-preview/grounding-preview.ts';
import { createProjectPicker } from '../features/project-picker/project-picker.ts';
import { createSkillMap } from '../features/skill-map/skill-map.ts';
import { createTripPreview } from '../features/trip-preview/trip-preview.ts';
import { createWorkTimeline } from '../features/work-timeline/work-timeline.ts';
import { createYarnHills } from '../features/yarn-hills/yarn-hills.ts';
import { preferences } from '../lib/preferences.ts';
import { createReadingPlace } from './reading-place.ts';
import { watchSections } from './sections.ts';
import { cat, clock, isStill, scene } from './site-chrome.ts';

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;

const classifier = createCatClassifier(find('[data-cat-classifier]'), { clock, isStill });
const hills = createYarnHills(find('[data-yarn-hills]'), { clock, isStill });
preferences.onThemeChange(() => {
  classifier.refreshColors();
  hills.refreshColors();
});

// The bridge in the background shows how the network is doing.
classifier.onScore(scene.addScore);

createProjectPicker(find('[data-project-picker]'));
createGroundingPreview(find('[data-grounding-preview]'));
createTripPreview(find('[data-trip-preview]'));
createWorkTimeline(find('[data-work-timeline]'));
createSkillMap(find('[data-skill-map]'));
createSleepingHenry(document.querySelector('[data-henry]')!);

/** Which board of the cat tree goes with each part of the page, from top to bottom. */
const boards: Record<string, string> = { top: 'home', about: 'about', projects: 'projects', network: 'projects', experience: 'work', skills: 'toolbox', contact: 'contact' };
/** Where there is something to watch. Everywhere else the scene keeps still, so it doesn't pull at your eyes while you read. */
const lively = ['top', 'network', 'contact'];
/** Boards that lead to a button on the first screen instead of a part of the page. */
const toButton = ['resume', 'cv'];

/** On phones Nami stays in view on the first screen, as long as she covers none of these. */
const firstScreenWords = [...document.querySelectorAll('.actions a, .quick-facts li, .bridge-note')];

const reading = createReadingPlace(boards, (board, asked) => {
  for (const link of document.querySelectorAll('[data-cat-tree] [aria-current]')) link.removeAttribute('aria-current');
  document.querySelector(`[data-cat-tree] a[data-perch="${board}"]`)?.setAttribute('aria-current', 'true');
  for (const id of toButton) find(`#${id}`).toggleAttribute('data-lit', asked && id === board);
  cat.goTo(board, asked || board === 'home' ? firstScreenWords : []);
});
watchSections(Object.keys(boards), (id) => {
  scene.setResting(!lively.includes(id));
  reading.read(id);
});

for (const link of document.querySelectorAll<HTMLElement>('[data-cat-tree] a[data-perch]')) {
  const board = link.dataset.perch!;
  link.addEventListener('click', () => {
    if (toButton.includes(board)) reading.ask(board);
    else if (board === 'home') reading.follow();
    else reading.interrupt();
  });
}
for (const event of ['wheel', 'touchmove']) window.addEventListener(event, reading.interrupt, { passive: true });
// Someone who clicked Resume or CV on another page lands on the first screen.
const landedOn = location.hash.slice(1);
if (toButton.includes(landedOn) && window.scrollY < window.innerHeight / 2) reading.ask(landedOn);

classifier.onPrint((name) => {
  if (Math.random() < 0.3) cat.react(name === 'nami' ? "That's my paw." : "That's Henry's. I can smell it.");
});
classifier.onMute(({ wrong }) => cat.react(wrong ? `You broke it. ${wrong} wrong.` : "Didn't need that one."));
