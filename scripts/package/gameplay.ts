import { finaleArt } from '../../src/ui/finaleArt';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveCaptureAssets } from '../../src/game/animation/captureAssets';
import { preloadBattle } from '../../src/game/animation/preloadBattle';
import { BISHOPS, bishopImages } from '../../src/game/animation/bishopAssets';
import { BATCH4, batch4Images } from '../../src/game/animation/batch4Assets';
import { BATCH5, batch5Images } from '../../src/game/animation/batch5Assets';
import { pawnAtlas } from '../../src/game/animation/pawnAssets';
import { CharacterRegistry } from '../../src/game/characters/CharacterRegistry';
import { boardSources, portraitIds } from '../../src/game/characters/boardPieceArt';
import { audioIds } from '../../src/game/audio/cues';

export function battleUrls() {
  const textures = new Map<string, string>();
  function image(key: string, url: string) {
    assert(!textures.has(key), 'Duplicate texture ' + key);
    textures.set(key, url);
  }
  const scene = { load: { image } } as unknown as Phaser.Scene;
  preloadBattle(scene);
  const images = [
    ...BISHOPS.flatMap(id => bishopImages(id)),
    ...BATCH4.flatMap(id => batch4Images(id)),
    ...BATCH5.flatMap(id => batch5Images(id)),
    pawnAtlas('hooligan'), pawnAtlas('meathead'),
  ];
  for (const entry of images) image(entry.key, entry.url);

  // These textures are cut from downloaded sheets in frameFireworm/frameKnight.
  const sources = new Map([
    ['fireworm-raider', 'fireworm-sheet'],
    ...['one_eye', 'windwalker'].flatMap(id => [1, 2].map(i =>
      [`knight-${id}-${i}`, `knight-${id}`] as const)),
  ]);
  const roster = CharacterRegistry.getInstance().getAll();
  for (const attacker of roster) for (const defender of roster) {
    const context = {
      attackerCharacterId: attacker.id, defenderCharacterId: defender.id,
      attackDefinitionId: attacker.captureAttackId ?? attacker.defaultAttackId,
      defenderPieceType: defender.pieceType, moveFrom: 'a1', moveTo: 'b2',
    };
    for (const presentation of ['arena', 'board'] as const) for (const reducedMotion of [false, true]) {
      const assets = resolveCaptureAssets({
        ...context, defenderColor: defender.faction === 'light' ? 'w' : 'b',
      }, { presentation, reducedMotion });
      for (const { key, url, fallback } of assets.images) {
        assert.equal(textures.get(key), url, 'Unregistered capture image ' + key);
        if (fallback) assert(textures.has(sources.get(fallback) ?? fallback), fallback);
      }
      for (const key of assets.eager) assert(textures.has(sources.get(key) ?? key), key);
    }
  }
  return [...textures.values(), ...Object.values(finaleArt)];
}

export function boardUrls() {
  const { frames } = JSON.parse(readFileSync('public' + boardSources[1], 'utf8'));
  const ids = Object.values(portraitIds).flatMap(side => Object.values(side).flat());
  assert.deepEqual(Object.keys(frames).sort(), ids.sort(), 'Board atlas roster mismatch');
  for (const id of ids) {
    assert(CharacterRegistry.getInstance().getById(id), id);
    const { x, y, w, h } = frames[id].frame;
    assert([x,y,w,h].every(Number.isInteger) && x >= 0 && y >= 0 && w > 0 && h > 0
      && x + w <= 720 && y + h <= 360, 'Invalid portrait ' + id);
  }
  return boardSources;
}

export function audioUrls() {
  return [...audioIds()].map(id => '/assets/audio/' + id + '.mp3');
}
