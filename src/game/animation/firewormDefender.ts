import type { AttackContext } from './attackTypes';
import type { PieceColor, PieceType } from '../../chess/chessTypes';
import { CharacterRegistry } from '../characters/CharacterRegistry';
import { KNIGHTS } from './knightAssets';
import { BISHOPS, bishopHeightRatio } from './bishopAssets';
import { BATCH5 } from './batch5Assets';

const CLASS_NAMES: Record<PieceType, string> = { p:'PAWN', r:'ROOK', n:'KNIGHT', b:'BISHOP', q:'QUEEN', k:'KING' };

export function resolveFirewormDefender(context: AttackContext, bishopAvailable = false, batch5Available = false, rookAvailable = false): {
  type: PieceType; color: PieceColor; label: string; texture?: string; frame?: string; facing?: -1 | 1; heightRatio?: number; rook?: 'hookfang' | 'common_or_garden';
} {
  const character = CharacterRegistry.getInstance().getById(context.defenderCharacterId);
  const type = context.defenderPieceType ?? character?.pieceType ?? 'p';
  const color = context.defenderColor ?? (character?.faction === 'light' ? 'w' : 'b');
  const matches = character?.pieceType === type && character.faction === (color === 'w' ? 'light' : 'dark');
  const id = context.defenderCharacterId;
  if (matches && id === 'fireworm') {
    return { type, color, label:'FIREWORM · ROOK', texture:'fireworm-ready', facing:1 };
  }
  if (matches && id === 'viking_warrior') {
    return { type, color, label:'HOOLIGAN WARRIOR · PAWN', texture:'knight-hooligan', facing:1 };
  }
  if (matches && rookAvailable && (id === 'hookfang' || id === 'common_or_garden')) {
    return { type, color, label:`${character.displayName.toUpperCase()} · ROOK`,
      texture:`batch4-${id}-ready`, rook:id, facing:1 };
  }
  if (batch5Available && matches && BATCH5.some(id => id === context.defenderCharacterId)) {
    return {type, color, label:`${character!.displayName.toUpperCase()} · ${CLASS_NAMES[type]}`,
      texture:`batch5-${context.defenderCharacterId}-ready`, facing:1,
      heightRatio:context.defenderCharacterId === 'valhallarama' ? 1199/1312 : 1024/1536};
  }
  if (bishopAvailable && matches && type === 'b' && BISHOPS.some(id => id === context.defenderCharacterId)) {
    return { type, color, label:`${character!.displayName.toUpperCase()} · BISHOP`,
      texture:`bishop-${context.defenderCharacterId}-ready`, facing:1 };
  }
  if (matches && type === 'n' && KNIGHTS.some(id => id === context.defenderCharacterId)) {
    return { type, color, label:`${character!.displayName.toUpperCase()} · KNIGHT`,
      texture:`knight-${context.defenderCharacterId}`, frame:'0', facing:1 };
  }
  if (context.defenderCharacterId === 'flamehuffer' && type === 'r' && color === 'b') {
    return { type, color, label:'FLAMEHUFFER · ROOK', texture:'flamehuffer', facing:-1 };
  }
  if (context.defenderCharacterId === 'rival_generic' && type === 'p' && color === 'b') {
    return { type, color, label:'MEATHEAD RAIDER · PAWN', texture:'fireworm-raider', frame:'defender', facing:1 };
  }
  const name = matches && !context.defenderCharacterId.includes('generic') ? character!.displayName.toUpperCase()
    : color === 'b' ? 'MEATHEAD' : 'HOOLIGAN';
  return { type, color, label:`${name} · ${CLASS_NAMES[type]}\nART PLACEHOLDER` };
}

export function defenderFlipX(sourceFacing: -1 | 1, attackerX: number, defenderX: number): boolean {
  return sourceFacing !== (Math.sign(attackerX - defenderX) || sourceFacing);
}

export function readyDefender(context: AttackContext, exists: (key: string) => boolean) {
  const id = context.defenderCharacterId;
  return resolveFirewormDefender(context, exists(`bishop-${id}-ready`),
    exists(`batch5-${id}-ready`), exists(`batch4-${id}-ready`));
}

export function isWideDragon(art: ReturnType<typeof readyDefender>) {
  return !!art.rook || art.texture === 'bishop-killer-ready';
}

export function defenderX(art: ReturnType<typeof readyDefender>, preferred: number) {
  // Allow 39 units of recoil (including Back.easeOut) and 195 for the rotated image.
  return isWideDragon(art) ? Math.min(preferred, 565) : preferred;
}

export function defenderDimensions(art: ReturnType<typeof readyDefender>, size: number): [number, number] {
  if (isWideDragon(art)) return [300, 200];
  const bishop = BISHOPS.find(id => art.texture === `bishop-${id}-ready`);
  if (bishop) return [size, size * bishopHeightRatio(bishop)];
  return [size / (art.heightRatio ?? 1), size];
}
