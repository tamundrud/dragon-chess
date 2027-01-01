export type BattleBeat = 'prepare' | 'launch' | 'contact' | 'recover' | 'release' | 'dive' | 'breathEnd';

type BattleCues = Partial<Record<BattleBeat, readonly string[]>>;

const generic: BattleCues = { launch: ['short_air'], contact: ['light_hit'] };

// These beats come from the existing visual callbacks. Candidate motion uses shared material Foley.
const battleCues: Record<string, BattleCues> = {
  fireworm: { prepare: ['inhale'], launch: ['ignite', 'flame'], contact: ['firework_hit'], recover: ['trill'] },
  windwalker: { launch: ['windwing'], dive: ['dive'], contact: ['wing_hit'] },
  one_eye: { launch: ['pounce'], contact: ['pounce_hit'] },
  driller_dragon: { launch: ['drill'], contact: ['drill_hit'] },
  poisonous_piffleworm: { launch: ['bubble'], contact: ['pop_hit'] },
  hiccup: { release: ['glider'], contact: ['glider_hit'] },
  toothless: { launch: ['chirp'], contact: ['light_hit'] },
  thuggory: { launch: ['shield'], contact: ['shield_hit'] },
  killer: { launch: ['killer_flame'], contact: ['soot_hit'] },
  hookfang: { launch: ['flame'], contact: ['soot_hit'] },
  flamehuffer: { launch: ['flame'], contact: ['soot_hit'] },
  common_or_garden: { launch: ['flame'], contact: ['soot_hit'] },
  stoick: { launch: ['shield'], release: ['short_air'], contact: ['light_hit'] },
  mogadon: { launch: ['shield'], release: ['short_air'], contact: ['shield_hit'] },
  valhallarama: { release: ['short_air'], contact: ['light_hit'] },
  hairy_scary_librarian: { release: ['short_air'], contact: ['shield_hit'] },
  hooligan_pawn: { launch: ['short_air'], contact: ['shield_hit'] },
  meathead_pawn: { launch: ['shield'], contact: ['wing_hit'] },
  fire_dragon: { prepare: ['inhale'], launch: ['ignite', 'flame'], contact: ['firework_hit'] },
};

export function captureCues(character: string): BattleCues {
  return battleCues[character] ?? generic;
}

export const boardCues = ['select', 'select_alt', 'move', 'move_alt', 'capture', 'menu', 'undo', 'check', 'mate'] as const;

export const finaleCues = {
  normal: { w: 'victory_w', b: 'victory_b' },
  fast: { w: 'victory_w_fast', b: 'victory_b_fast' },
} as const;

export const loops = { menu: 'harbor', game: 'hearth', music: 'lyre' } as const;

export function audioIds() {
  const beats = [generic, ...Object.values(battleCues)].flatMap(cues => Object.values(cues).flat());
  return new Set([...boardCues, ...Object.values(finaleCues.normal), ...Object.values(finaleCues.fast), ...beats, ...Object.values(loops)]);
}
