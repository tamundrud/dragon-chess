import type { BattleImage } from './battleImages';

export const BISHOPS = ['hiccup', 'toothless', 'thuggory', 'killer'] as const;
export type BishopId = typeof BISHOPS[number];
const POSES = ['ready', 'action', 'proud'] as const;

export function bishopHeightRatio(id: BishopId): number {
  return id === 'hiccup' ? 1199 / 1312 : id === 'toothless' ? 1145 / 1374 : 1024 / 1536;
}

export function bishopImages(id: BishopId | null, defender?: BishopId, timeoutMs?: number): BattleImage[] {
  const poses = id === 'hiccup' ? [...POSES, 'release', 'glider'] : POSES;
  const image = (name: string) => ({ key: `bishop-${name}`, url: `/art/bishops/${name}.webp`, timeoutMs });
  const required = id ? poses.map(pose => image(`${id}-${pose}`)) : [];
  return defender && defender !== id
    ? [...required, { ...image(`${defender}-ready`), optional: true }]
    : required;
}
