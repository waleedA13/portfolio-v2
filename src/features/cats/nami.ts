import type { CatDefinition } from './sprite-sheet.ts';

export const nami: CatDefinition = {
  name: 'Nami',
  // Raise ?v= whenever the picture changes, or browsers can pair an old sheet with new code.
  sheet: { src: '/assets/img/nami.webp?v=2', columns: 24, rows: 4 },
  strideInWidths: 0.4375,
  walkFramesPerSecond: 24,
  walk: { left: { row: 0, frames: 24 }, right: { row: 2, frames: 24 } },
  sit: { left: { row: 1, frames: 4 }, right: { row: 3, frames: 4 } },
  faces: { calm: 0, blink: 1, meow: 2, tail: 3 },
  lines: [
    'Mrrp.',
    'My loss function is an empty bowl.',
    'Still training. Try treats.',
    'Attention is all I need.',
    'I overfit to cardboard boxes.',
    'Nap epoch 12 of 400.',
    'I was labeled "good cat". Bad data.',
    'Dropout is when I leave the room.',
  ],
};
