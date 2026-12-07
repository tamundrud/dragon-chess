import { PieceColor, PieceType } from '../../chess/chessTypes';
import { PAWN_ATTACK_IDS } from '../animation/pawnAssets';
import { CharacterDefinition } from './characterTypes';

export class CharacterRegistry {
  private static instance: CharacterRegistry;
  private characters: Map<string, CharacterDefinition> = new Map();
  private squareAssignments: Map<string, string> = new Map([
    ['c1', 'hiccup'],
    ['f1', 'toothless'],
    ['c8', 'thuggory'],
    ['f8', 'killer'],
    ['a1', 'fireworm'],
    ['a8', 'flamehuffer'],
    ['h8', 'common_or_garden'],
    ['h1', 'hookfang'],
    ['b1', 'windwalker'],
    ['g1', 'one_eye'],
    ['b8', 'driller_dragon'],
    ['g8', 'poisonous_piffleworm'],
  ]);
  private pieceTypeAssignments: Map<string, string> = new Map([
    ['w_n', 'windwalker'],
    ['w_k', 'stoick'],
    ['w_q', 'valhallarama'],
    ['b_k', 'mogadon'],
    ['b_q', 'hairy_scary_librarian'],
    ['w_p', 'viking_warrior'],
    ['w_r', 'fireworm'],
    ['w_b', 'hiccup'],
    ['b_b', 'thuggory'],
    ['b_p', 'rival_generic'],
    ['b_n', 'driller_dragon'],
  ]);

  private constructor() {
    this.registerDefaults();
  }

  public static getInstance(): CharacterRegistry {
    if (!CharacterRegistry.instance) {
      CharacterRegistry.instance = new CharacterRegistry();
    }
    return CharacterRegistry.instance;
  }

  private registerDefaults(): void {
    this.register({
      id: 'fireworm', displayName: 'Fireworm', faction: 'light', pieceType: 'r',
      boardTokenAsset: 'token_fireworm_temp', attackStageAsset: 'fireworm-rig',
      defaultAttackId: 'fireworm_fireworks', artStatus: 'temporary',
      personalityTags: ['mischievous', 'exuberant', 'confident'],
    });
    this.register({
      id: 'hookfang', displayName: 'Hookfang', faction: 'light', pieceType: 'r',
      boardTokenAsset: 'token_hookfang_temp', attackStageAsset: 'stage_hookfang_temp',
      defaultAttackId: 'generic_strike', artStatus: 'temporary', personalityTags: ['proud'],
    });
    this.register({
      id: 'flamehuffer', displayName: 'Flamehuffer', faction: 'dark', pieceType: 'r',
      boardTokenAsset: 'token_flamehuffer_temp', attackStageAsset: 'flamehuffer',
      defaultAttackId: 'rival_strike', artStatus: 'temporary', personalityTags: ['bellows_chest', 'startled'],
    });
    this.register({
      id: 'common_or_garden', displayName: 'Common or Garden Dragon', faction: 'dark', pieceType: 'r',
      boardTokenAsset: 'token_garden_temp', attackStageAsset: 'stage_garden_temp',
      defaultAttackId: 'rival_strike', artStatus: 'temporary', personalityTags: ['unassuming'],
    });
    for (const [id, displayName, faction, attack] of [
      ['windwalker', 'Windwalker', 'light', 'windwalker_swoop'],
      ['one_eye', 'One Eye', 'light', 'one_eye_pounce'],
      ['driller_dragon', 'Driller-Dragon', 'dark', 'driller_charge'],
      ['poisonous_piffleworm', 'Poisonous Piffleworm', 'dark', 'piffle_bubble'],
    ] as const) {
      this.register({ id, displayName, faction, pieceType: 'n', boardTokenAsset: `token_${id}_temp`,
        attackStageAsset: id, defaultAttackId: attack, artStatus: 'temporary', personalityTags: [] });
    }
    for (const [id, displayName, faction] of [
      ['hiccup', 'Hiccup', 'light'], ['toothless', 'Toothless', 'light'],
      ['thuggory', 'Thuggory', 'dark'], ['killer', 'Killer', 'dark'],
    ] as const) {
      this.register({ id, displayName, faction, pieceType: 'b', boardTokenAsset: `token_${id}_temp`,
        attackStageAsset: id, defaultAttackId: faction === 'light' ? 'generic_strike' : 'rival_strike',
        artStatus: 'temporary', personalityTags: [] });
    }
    // Light Faction (Berk)
    this.register({
      id: 'stoick',
      displayName: 'Stoick the Vast',
      faction: 'light',
      pieceType: 'k',
      boardTokenAsset: 'token_stoick_temp',
      attackStageAsset: 'stage_stoick_temp',
      defaultAttackId: 'axe_smash',
      artStatus: 'temporary',
      personalityTags: ['immensely_strong', 'confident', 'protective', 'heroic'],
    });

    this.register({
      id: 'valhallarama',
      displayName: 'Valhallarama',
      faction: 'light',
      pieceType: 'q',
      boardTokenAsset: 'token_valhallarama_temp',
      attackStageAsset: 'stage_valhallarama_temp',
      defaultAttackId: 'decisive_arc',
      artStatus: 'temporary',
      personalityTags: ['direct', 'heroic', 'controlled', 'efficient'],
    });

    this.register({
      id: 'fire_dragon',
      displayName: 'Fire Dragon',
      faction: 'light',
      pieceType: 'n',
      boardTokenAsset: 'token_fire_dragon',
      attackStageAsset: 'stage_fire_dragon',
      defaultAttackId: 'fire_stream_attack',
      artStatus: 'temporary',
      personalityTags: ['powerful', 'expressive', 'mischievous', 'proud_of_fire'],
    });

    this.register({
      id: 'viking_warrior',
      displayName: 'Viking Warrior',
      faction: 'light',
      pieceType: 'p',
      boardTokenAsset: 'token_viking_pawn_temp',
      attackStageAsset: 'stage_viking_pawn_temp',
      defaultAttackId: 'shield_bash',
      captureAttackId: PAWN_ATTACK_IDS.w,
      artStatus: 'temporary',
      personalityTags: ['brave', 'determined', 'smaller_scale'],
    });

    this.register({
      id: 'light_generic',
      displayName: 'Berk Defender',
      faction: 'light',
      pieceType: 'r',
      boardTokenAsset: 'token_light_generic_temp',
      attackStageAsset: 'stage_light_generic_temp',
      defaultAttackId: 'generic_strike',
      artStatus: 'temporary',
      personalityTags: ['heroic'],
    });

    // Dark Faction (Rival Clan)
    for (const [id, displayName, pieceType] of [
      ['mogadon', 'Mogadon the Meathead', 'k'],
      ['hairy_scary_librarian', 'Hairy Scary Librarian', 'q'],
    ] as const) {
      this.register({ id, displayName, faction: 'dark', pieceType,
        boardTokenAsset: `token_${id}_temp`, attackStageAsset: `stage_${id}_temp`,
        defaultAttackId: 'rival_strike', artStatus: 'temporary', personalityTags: [] });
    }
    this.register({
      id: 'rival_generic',
      displayName: 'Rival Raider',
      faction: 'dark',
      pieceType: 'p',
      boardTokenAsset: 'token_rival_generic_temp',
      attackStageAsset: 'stage_rival_generic_temp',
      defaultAttackId: 'rival_strike',
      captureAttackId: PAWN_ATTACK_IDS.b,
      artStatus: 'temporary',
      personalityTags: ['contrasting', 'aggressive'],
    });
  }

  public register(definition: CharacterDefinition): void {
    this.characters.set(definition.id, definition);
  }

  public assignToSquare(square: string, characterId: string): void {
    this.squareAssignments.set(square, characterId);
  }

  public assignToPieceType(color: PieceColor, type: PieceType, characterId: string): void {
    this.pieceTypeAssignments.set(`${color}_${type}`, characterId);
  }

  public getById(id: string): CharacterDefinition | undefined {
    return this.characters.get(id);
  }

  public getByPiece(color: PieceColor, type: PieceType, square?: string): CharacterDefinition {
    if (square && this.squareAssignments.has(square)) {
      const charId = this.squareAssignments.get(square)!;
      const char = this.characters.get(charId);
      if (char && char.pieceType === type && char.faction === (color === 'w' ? 'light' : 'dark')) return char;
    }
    const key = `${color}_${type}`;
    if (this.pieceTypeAssignments.has(key)) {
      const charId = this.pieceTypeAssignments.get(key)!;
      const char = this.characters.get(charId);
      if (char) return char;
    }
    const faction = color === 'w' ? 'light' : 'dark';
    if (faction === 'dark') {
      return this.characters.get('rival_generic')!;
    }
    switch (type) {
      case 'k': return this.characters.get('stoick')!;
      case 'q': return this.characters.get('valhallarama')!;
      case 'n': return this.characters.get('fire_dragon')!;
      case 'p': return this.characters.get('viking_warrior')!;
      default: return this.characters.get('light_generic')!;
    }
  }

  public getAll(): CharacterDefinition[] {
    return Array.from(this.characters.values());
  }
}
