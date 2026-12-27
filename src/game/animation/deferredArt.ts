import type { BattleImage } from './battleImages';
import { KNIGHTS } from './knightAssets';

// Canvas cuts and rig frames are drawables, never separate downloads.
function source(key: string, path: string, width: number, height: number): BattleImage {
  return {
    key, url: `/art/${path}.webp`, timeoutMs: 20_000,
    install(textures, image) {
      if (image.naturalWidth === width && image.naturalHeight === height) textures.addImage(key, image);
    },
  };
}

export const deferredArt = [
  source('fireworm-cove', 'fireworm/cove', 1448, 1086),
  ...['ready', 'breath', 'proud'].map(pose => source(`fireworm-${pose}`, `fireworm/${pose}`, 1254, 1254)),
  source('flamehuffer', 'fireworm/flamehuffer', 1254, 1254),
  source('knight-piffle-release', 'knights/piffle-release', 1402, 1122),
  source('knight-hooligan', 'knights/hooligan', 1214, 1295),
  ...KNIGHTS.map(id => {
    const [width, height] = id === 'windwalker' ? [2167, 725]
      : id === 'poisonous_piffleworm' ? [1881, 836] : [2172, 724];
    return source(`knight-${id}`, `knights/${id}`, width, height);
  }),
];
