import type { BattleImage } from './battleImages';

export const BATCH5 = ['mogadon', 'valhallarama', 'hairy_scary_librarian'] as const;
export type Batch5Id = typeof BATCH5[number];
const poses: Record<Batch5Id, readonly string[]> = {
  mogadon:['ready','action','proud'], valhallarama:['ready','action','contact','proud'],
  hairy_scary_librarian:['ready','guard','blue','red','action','proud'],
};

export function batch5Images(id: Batch5Id, readyOnly = false): BattleImage[] {
  return (readyOnly ? ['ready'] : poses[id]).map(pose => ({
    key: `batch5-${id}-${pose}`, url: `/art/batch5/${id}-${pose}.webp`,
  }));
}
