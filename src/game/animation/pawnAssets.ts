import type Phaser from 'phaser';
import type { AttackContext } from './attackTypes';

export type PawnFaction = 'hooligan' | 'meathead';

export const PAWN_ATTACK_IDS = { w: 'hooligan_shield_skid', b: 'meathead_shoulder_bump' } as const;
export const PAWN_FRAME_SIZE = 512;
export const PAWN_FOOTLINE = 472;
export const PAWN_DEFENDER_LOAD_MS = 1000;
export const pawnTexture = (faction: PawnFaction) => `pawn-${faction}`;

export function pawnAttacker(context: AttackContext): PawnFaction | undefined {
  if (context.attackDefinitionId === PAWN_ATTACK_IDS.w) return 'hooligan';
  if (context.attackDefinitionId === PAWN_ATTACK_IDS.b) return 'meathead';
}

export function pawnDefender(context: AttackContext): PawnFaction | undefined {
  if (context.defenderPieceType !== 'p') return;
  if (context.defenderColor === 'w' && context.defenderCharacterId === 'viking_warrior') return 'hooligan';
  if (context.defenderColor === 'b' && context.defenderCharacterId === 'rival_generic') return 'meathead';
}

export function pawnFacesLeft(context: AttackContext): boolean {
  return context.moveFrom[0] > (context.defenderSquare ?? context.moveTo)[0];
}

export function pawnRookDefender(context: AttackContext): 'hookfang' | 'common_or_garden' | undefined {
  if (context.defenderPieceType !== 'r') return;
  if (context.defenderColor === 'w' && context.defenderCharacterId === 'hookfang') return 'hookfang';
  if (context.defenderColor === 'b' && context.defenderCharacterId === 'common_or_garden') return 'common_or_garden';
}

export function loadPawnAtlas(scene: Phaser.Scene, faction: PawnFaction, done: (available: boolean) => void, timeoutMs = 4000): () => void {
  const key = pawnTexture(faction);
  if (scene.textures.exists(key)) {
    done(true);
    return () => {};
  }

  const image = new Image();
  let pending = true;
  const cancel = () => {
    if (!pending) return;
    pending = false;
    clearTimeout(timeout);
    image.onload = null;
    image.onerror = null;
    if (!image.complete) image.removeAttribute('src');
  };
  const finish = (available: boolean) => {
    if (!pending) return;
    cancel();
    done(available);
  };
  const timeout = setTimeout(() => finish(false), timeoutMs);
  image.onerror = () => finish(false);
  image.onload = () => {
    if (!pending) return;
    if (image.naturalWidth !== PAWN_FRAME_SIZE * 3 || image.naturalHeight !== PAWN_FRAME_SIZE * 2) {
      finish(false);
      return;
    }
    if (!scene.textures.exists(key)) {
      scene.textures.addSpriteSheet(key, image, { frameWidth: PAWN_FRAME_SIZE, frameHeight: PAWN_FRAME_SIZE });
    }
    finish(scene.textures.exists(key));
  };
  image.src = `/art/batch6/${faction}.webp`;
  return cancel;
}
