import { AttackDefinition } from './attackTypes';
import { PAWN_ATTACK_IDS } from './pawnAssets';

export class AttackRegistry {
  private static instance: AttackRegistry;
  private attacks: Map<string, AttackDefinition> = new Map();

  private constructor() {
    this.registerDefaults();
  }

  public static getInstance(): AttackRegistry {
    if (!AttackRegistry.instance) {
      AttackRegistry.instance = new AttackRegistry();
    }
    return AttackRegistry.instance;
  }

  private registerDefaults(): void {
    this.register({
      id: 'fireworm_fireworks', displayName: 'Fireworm’s spark of mischief',
      description: 'Illustrated neck and wing anticipation, painted flame ribbons, colourful fireworks and comic recoil.',
      totalDuration: 3350, anticipationDuration: 850, strikeDuration: 480,
      impactTime: 1330, recoveryDuration: 2020, screenShake: false, hitPause: false,
      soundCueIds: [], effectIds: ['painted_flame', 'colour_sparks', 'soft_smoke'],
    });
    for (const [id, displayName, description] of [
      ['windwalker_swoop', 'Windwalker swoop', 'A sweeping airborne dive'],
      ['one_eye_pounce', 'One Eye pounce', 'A playful sabre-toothed pounce'],
      ['driller_charge', 'Driller charge', 'A spiralling horn charge'],
      ['piffle_bubble', 'Piffle bubble', 'A drifting purple bubble'],
    ]) this.register({ id, displayName, description, totalDuration: 3350, anticipationDuration: 850,
      strikeDuration: 480, impactTime: 1330, recoveryDuration: 2020,
      screenShake: false, hitPause: false, soundCueIds: [], effectIds: [] });
    // Fire Dragon Vertical Slice Attack
    this.register({
      id: 'fire_stream_attack',
      displayName: 'Fire Stream',
      description: 'Braces, inhales, glows, emits smoke embers, launches fire stream towards defender, impact soot cloud, satisfied recovery.',
      totalDuration: 2600,
      anticipationDuration: 800,
      strikeDuration: 800,
      impactTime: 1600,
      recoveryDuration: 1000,
      screenShake: true,
      hitPause: true,
      soundCueIds: ['fire_ignite', 'fire_stream', 'fire_impact', 'camera_rumble'],
      effectIds: ['glow_throat', 'smoke_embers', 'flame_core', 'soot_cloud'],
    });

    // Stoick Axe Smash
    this.register({
      id: 'axe_smash',
      displayName: 'Royal Axe Smash',
      description: 'Confident windup, heavy overhead smash with wood splinter particles and camera shake.',
      totalDuration: 2000,
      anticipationDuration: 600,
      strikeDuration: 600,
      impactTime: 1200,
      recoveryDuration: 800,
      screenShake: true,
      hitPause: true,
      soundCueIds: ['weapon_whoosh', 'heavy_impact'],
      effectIds: ['wood_splinters', 'dust_cloud'],
    });

    // Valhallarama Decisive Arc
    this.register({
      id: 'decisive_arc',
      displayName: 'Decisive Weapon Arc',
      description: 'Short ready pose, fast advance, clean weapon arc, precise impact, firm landing.',
      totalDuration: 1800,
      anticipationDuration: 500,
      strikeDuration: 500,
      impactTime: 1000,
      recoveryDuration: 800,
      screenShake: false,
      hitPause: true,
      soundCueIds: ['weapon_whoosh', 'shield_impact'],
      effectIds: ['spark_impact'],
    });

    this.register({
      id: PAWN_ATTACK_IDS.w,
      displayName: 'Shield skid',
      description: 'An oversized shield pulls the Hooligan into a skid and clack.',
      totalDuration: 1900, anticipationDuration: 530, strikeDuration: 300,
      impactTime: 830, recoveryDuration: 1070, screenShake: false, hitPause: false,
      soundCueIds: [], effectIds: ['dust_cloud', 'spark_impact'],
    });
    this.register({
      id: PAWN_ATTACK_IDS.b,
      displayName: 'Shoulder bump',
      description: 'One heavy step, a padded bump, and a visor that will not stay put.',
      totalDuration: 2000, anticipationDuration: 580, strikeDuration: 300,
      impactTime: 880, recoveryDuration: 1120, screenShake: false, hitPause: false,
      soundCueIds: [], effectIds: ['dust_cloud', 'spark_impact'],
    });

    // Temporary Viking shield bash
    this.register({
      id: 'shield_bash',
      displayName: 'Shield Bash',
      description: 'Determined charge and sturdy shield collision with knockback recoil.',
      totalDuration: 1500,
      anticipationDuration: 400,
      strikeDuration: 500,
      impactTime: 900,
      recoveryDuration: 600,
      screenShake: false,
      hitPause: false,
      soundCueIds: ['shield_impact'],
      effectIds: ['dust_cloud'],
    });

    // Generic Strikes
    this.register({
      id: 'generic_strike',
      displayName: 'Heroic Strike',
      description: 'Standard temporary strike animation.',
      totalDuration: 1400,
      anticipationDuration: 400,
      strikeDuration: 400,
      impactTime: 800,
      recoveryDuration: 600,
      screenShake: false,
      hitPause: false,
      soundCueIds: ['weapon_whoosh'],
      effectIds: ['dust_cloud'],
    });

    this.register({
      id: 'rival_strike',
      displayName: 'Rival Raid',
      description: 'Standard temporary rival clan capture attack.',
      totalDuration: 1400,
      anticipationDuration: 400,
      strikeDuration: 400,
      impactTime: 800,
      recoveryDuration: 600,
      screenShake: false,
      hitPause: false,
      soundCueIds: ['weapon_whoosh'],
      effectIds: ['dust_cloud'],
    });

    this.register({
      id: 'test_attack',
      displayName: 'Vertical Slice Test Attack',
      description: 'Simple 5-phase test attack: anticipation, movement, impact, defender reaction, recovery.',
      totalDuration: 1500,
      anticipationDuration: 300,
      strikeDuration: 300,
      impactTime: 400,
      recoveryDuration: 500,
      screenShake: true,
      hitPause: false,
      soundCueIds: ['weapon_whoosh', 'heavy_impact'],
      effectIds: ['spark_impact', 'dust_cloud'],
    });
  }

  public register(definition: AttackDefinition): void {
    this.attacks.set(definition.id, definition);
  }

  public getById(id: string): AttackDefinition | undefined {
    return this.attacks.get(id);
  }

  public getAll(): AttackDefinition[] {
    return Array.from(this.attacks.values());
  }
}
