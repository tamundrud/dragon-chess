import type { PieceColor } from '../chess/chessTypes';

export const finaleDurationMs = 5600;

// Four rows of four painted poses. Keep the nose, shield and landing beats
// aligned with scripts/audio/render.py even when the browser misses frames.
export const finaleArt = { w: '/art/finale/w.webp', b: '/art/finale/b.webp' };
const beats = {
  w: [[0,0],[820,1],[1090,2],[1390,3],[1650,4],[1850,5],[2190,6],[2500,7],
      [2690,8],[2870,9],[3030,10],[3290,11],[3450,12],[4340,13],[4780,14],[5200,15]],
  b: [[0,0],[690,1],[830,2],[1000,1],[1180,3],[1470,4],[1770,5],[2050,6],[2290,7],
      [2520,8],[2680,9],[2930,10],[3260,11],[3450,12],[3960,13],[4630,14],[5200,15]],
};

export function poseAt(side: PieceColor, ms: number) {
  let pose = 0;
  for (const [start, frame] of beats[side]) {
    if (ms < start) break;
    pose = frame;
  }
  return pose;
}
