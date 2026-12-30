import { expect, it } from 'vitest';
import { CharacterRegistry } from '../game/characters/CharacterRegistry';
import { resolveCaptureAssets } from '../game/animation/captureAssets';
import { readyDefender, defenderDimensions, defenderX } from '../game/animation/firewormDefender';

const sides = [
  ['viking_warrior','windwalker','one_eye','hiccup','toothless','fireworm','hookfang','valhallarama','stoick'],
  ['rival_generic','driller_dragon','poisonous_piffleworm','thuggory','killer','flamehuffer','common_or_garden','hairy_scary_librarian','mogadon'],
];
for (const [side, attackers] of sides.entries()) {
  for (const attacker of attackers) {
    it(`loads every opposing defender for ${attacker}`, () => {
      const registry = CharacterRegistry.getInstance();
      for (const id of sides[1-side].slice(0,-1)) {
        const context = {
          attackerCharacterId: attacker, defenderCharacterId: id,
          defenderPieceType: registry.getById(id)!.pieceType, defenderColor: side ? 'w' as const : 'b' as const,
          attackDefinitionId: registry.getById(attacker)!.captureAttackId ?? registry.getById(attacker)!.defaultAttackId, moveFrom:'e4', moveTo:'d5',
        };
        for (const presentation of ['board','arena'] as const) {
          const { eager, images } = resolveCaptureAssets(context, {presentation, reducedMotion:false});
          const keys = new Set([...eager,...images.map(i => i.key)]);
          const art = readyDefender(context, key => keys.has(key));
          if (id === 'hookfang' || id === 'common_or_garden') {
            expect(images).toContainEqual(expect.objectContaining({key:`batch4-${id}-ready`, optional:true,
              timeoutMs: attacker === attackers[0] ? 1000 : undefined}));
            expect(readyDefender(context, () => false).texture).toBeUndefined();
            expect(readyDefender({...context, defenderPieceType:'b'}, () => true).texture).toBeUndefined();
          }
          if (attacker === attackers[0] && id === sides[1-side][0]) {
            expect(keys.has(side ? 'pawn-hooligan' : 'pawn-meathead')).toBe(true);
          } else {
            expect(keys.has(art.texture!), id).toBe(true);
            expect(art.label).not.toContain('PLACEHOLDER');
          }
          if (['killer','hookfang','common_or_garden'].includes(id)) {
            const [width,height] = defenderDimensions(art, id === 'killer' ? 215 : 275);
            expect([width,height]).toEqual([300,200]);
            // Largest recoil and rotation including the 10% Back.easeOut overshoot.
            const angle = 14 * 1.1 * Math.PI / 180;
            const edge = defenderX(art,650) + 35 * 1.1 + width/2 * Math.cos(angle) + height * .94 * Math.sin(angle);
            expect(edge).toBeLessThan(800);
          }
        }
      }
    });
  }
}
