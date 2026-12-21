import type { BattleImage } from './battleImages';

export const BATCH4 = ['hookfang', 'flamehuffer', 'common_or_garden', 'stoick'] as const;
export type Batch4Id = typeof BATCH4[number];
const poses: Record<Batch4Id, readonly string[]> = {
  hookfang:['ready','action'], flamehuffer:['ready','action'], common_or_garden:['ready','action'],
  stoick:['charge','slip','tumble','confused','proud'],
};

export function batch4Images(id: Batch4Id, readyOnly = false): BattleImage[] {
  return (readyOnly ? ['ready'] : poses[id]).map(pose => ({
    key: `batch4-${id}-${pose}`, url: `/art/batch4/${id}-${pose}.webp`,
  }));
}
