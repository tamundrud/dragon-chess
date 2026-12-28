import type Phaser from 'phaser';

export const KNIGHTS = ['windwalker', 'one_eye', 'driller_dragon', 'poisonous_piffleworm'] as const;
export type KnightId = typeof KNIGHTS[number];

export function preloadKnights(scene: Phaser.Scene): void {
  scene.load.image('knight-piffle-release', '/art/knights/piffle-release.webp');
  scene.load.image('knight-hooligan', '/art/knights/hooligan.webp');
  for (const id of KNIGHTS) scene.load.image(`knight-${id}`, `/art/knights/${id}.webp`);
}

const frames: Record<KnightId, [number, number, number, number][]> = {
  windwalker: [[0, 0, 770, 725], [770, 0, 767, 725], [1537, 0, 630, 725]],
  one_eye: [[0, 0, 780, 724], [780, 0, 740, 724], [1520, 0, 652, 724]],
  driller_dragon: [[0, 0, 720, 724], [720, 0, 810, 724], [1530, 0, 642, 724]],
  poisonous_piffleworm: [[0, 0, 625, 836], [625, 0, 700, 836], [1325, 0, 556, 836]],
};

const cuts = {
  one_eye: [780, 1510, 1534, 480, 724],
  windwalker: [770, 1535, 1540, 550, 725],
} as const;

export function knightPoses(id: KnightId) {
  const key = `knight-${id}`;
  return frames[id].map((_, index) => {
    if (id === 'poisonous_piffleworm' && index === 1) return { key: 'knight-piffle-release' };
    if (index > 0 && id in cuts) return { key: `${key}-${index}` };
    return { key, frame: String(index) };
  });
}

export function frameKnight(scene: Phaser.Scene, id: KnightId): boolean {
  const key = `knight-${id}`;
  if (!scene.textures.exists(key)) return false;
  const texture = scene.textures.get(key);
  const source = texture.getSourceImage() as HTMLImageElement;
  if (!frames[id].every(([x, y, w, h]) => source.width >= x+w && source.height >= y+h)) return false;
  // Separate the overlapping silhouettes above and below the measured split.
  if (id === 'one_eye' || id === 'windwalker') {
    const [left, boundary, right, split, height] = cuts[id];
    const poses = knightPoses(id);
    for (const [index, start, width] of [[1, left, right-left], [2, boundary, source.width-boundary]] as const) {
      const { key } = poses[index];
      if (scene.textures.exists(key)) continue;
      const canvas = scene.textures.createCanvas(key, width, height);
      if (!canvas) return false;
      const ctx = canvas.getContext();
      if (index === 1) {
        ctx.drawImage(source, start, 0, boundary-start, split, 0, 0, boundary-start, split);
        ctx.drawImage(source, start, split, right-start, height-split, 0, split, right-start, height-split);
      } else {
        ctx.drawImage(source, start, 0, width, split, 0, 0, width, split);
        ctx.drawImage(source, right, split, source.width-right, height-split, right-start, split, source.width-right, height-split);
      }
      canvas.refresh();
    }
  }
  frames[id].forEach(([x, y, width, height], i) => {
    if (!texture.has(String(i))) texture.add(String(i), 0, x, y, width, height);
  });
  return frames[id].every((_, i) => texture.has(String(i)));
}
