import type { AttackContext, AttackPlaybackSettings } from './attackTypes';
import { BATCH4, batch4Images } from './batch4Assets';
import { BATCH5, batch5Images } from './batch5Assets';
import { BISHOPS, bishopImages } from './bishopAssets';
import { KNIGHTS, knightPoses } from './knightAssets';
import { pawnAtlas, pawnAttacker, pawnDefender, pawnRookDefender, PAWN_DEFENDER_LOAD_MS } from './pawnAssets';
import { resolveFirewormDefender } from './firewormDefender';
import type { BattleImage } from './battleImages';

export interface CaptureAssets {
  drawables: string[];
  images: BattleImage[];
}

export function illustratedAttacker(context: AttackContext) {
  const attacker = context.attackerCharacterId;
  const pawn = pawnAttacker(context);
  const knight = KNIGHTS.find(id => id === attacker);
  const bishop = BISHOPS.find(id => id === attacker);
  const batch4 = BATCH4.find(id => id === attacker);
  const batch5 = BATCH5.find(id => id === attacker);
  return { pawn, knight, bishop, batch4, batch5 };
}

export function attackPoses(id?: string): string[] {
  const knight = KNIGHTS.find(name => name === id);
  if (knight) return [...new Set(knightPoses(knight).map(pose => pose.key))];
  return id === 'fireworm' ? ['fireworm-ready', 'fireworm-breath', 'fireworm-proud'] : [];
}

export function resolveCaptureAssets(context: AttackContext, settings: Pick<AttackPlaybackSettings, 'presentation' | 'reducedMotion'>,
  actor = illustratedAttacker(context)): CaptureAssets {
  const { attackerCharacterId: attacker, defenderCharacterId: defender } = context;
  const drawables: string[] = settings.presentation === 'arena' ? ['fireworm-cove'] : [];
  const images: BattleImage[] = [];
  const { pawn, bishop, batch4, batch5 } = actor;

  // Resolve intended art independently of what happens to be cached right now.
  const { texture, type, color } = resolveFirewormDefender(context, true, true);
  const bishopTarget = BISHOPS.find(id => texture && id === defender);
  const batch5Target = BATCH5.find(id => texture && id === defender);
  const pawnTarget = pawn && pawnDefender(context);
  const rookTarget = pawn && pawnRookDefender(context);
  const budget = pawn ? PAWN_DEFENDER_LOAD_MS : undefined;
  images.push(...bishopImages(bishop ?? null, bishopTarget, budget));
  if (batch5Target) images.push({ ...batch5Images(batch5Target, true)[0], optional: true, timeoutMs: budget });
  if (pawnTarget) images.push({ ...pawnAtlas(pawnTarget), priority: 'high', fallback: texture, optional: true, timeoutMs: budget });
  if (rookTarget) images.push({ ...batch4Images(rookTarget, true)[0], optional: true, timeoutMs: budget });

  if (defender === 'fireworm' && type === 'r' && color === 'w') drawables.push('fireworm-ready');
  if (!pawn && defender === 'viking_warrior' && type === 'p' && color === 'w') drawables.push('knight-hooligan');
  if (texture && !pawnTarget && !bishopTarget && !batch5Target) drawables.push(texture);

  if (pawn) images.push(pawnAtlas(pawn));
  else if (batch5) images.push(...batch5Images(batch5));
  else if (batch4) images.push(...batch4Images(batch4));
  else drawables.push(...attackPoses(attacker));
  const usesFlame = attacker === 'fireworm' || bishop === 'killer' || (batch4 && batch4 !== 'stoick');
  if (usesFlame && !settings.reducedMotion) drawables.push('fireworm-sheet');
  return { drawables, images };
}
