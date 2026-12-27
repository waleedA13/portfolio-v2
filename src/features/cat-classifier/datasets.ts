import { createRandom } from '../../lib/random.ts';
import type { Sample } from './network.ts';

export type DatasetName = 'easy' | 'rings' | 'yarn';

const wobble = (random: () => number, amount: number) => (random() + random() - 1) * amount;

const generators: Record<DatasetName, (random: () => number) => Sample[]> = {
  /** Two piles that overlap a little. */
  easy(random) {
    return Array.from({ length: 36 }, (_, i) => {
      const label = (i % 2) as 0 | 1;
      const side = label ? 1 : -1;
      return { x: -side * 0.38 + wobble(random, 0.55), y: side * 0.32 + wobble(random, 0.6), label };
    });
  },
  /** Henry in the middle, Nami running circles around him. */
  rings(random) {
    return Array.from({ length: 44 }, (_, i) => {
      const label = (i % 2) as 0 | 1;
      const angle = (i / 44) * Math.PI * 2 + wobble(random, 0.2);
      const radius = label ? 0.76 + wobble(random, 0.12) : Math.sqrt(random()) * 0.36;
      return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius, label };
    });
  },
  /** Two threads wound around each other. */
  yarn(random) {
    return Array.from({ length: 64 }, (_, i) => {
      const label = (i % 2) as 0 | 1;
      const along = (i >> 1) / 31;
      const angle = along * Math.PI * 2.6 + label * Math.PI;
      const radius = 0.14 + along * 0.72;
      return {
        x: Math.cos(angle) * radius + wobble(random, 0.03),
        y: Math.sin(angle) * radius + wobble(random, 0.03),
        label,
      };
    });
  },
};

export function makeDataset(name: DatasetName, seed = 7): Sample[] {
  return generators[name](createRandom(seed));
}
