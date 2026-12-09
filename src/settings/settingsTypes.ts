export type AnimationMode = 'normal' | 'fast' | 'instant';

export type AttackPresentation = 'board' | 'arena';

export interface GameSettings {
  attackPresentation: AttackPresentation;
  animationEnabled: boolean;
  animationMode: AnimationMode;
  reducedMotion: boolean;
  effectsMuted: boolean;
  effectsVolume: number;
  musicMuted: boolean;
  musicVolume: number;
  musicEnabled: boolean;
  ambienceEnabled: boolean;
}

export type SettingsListener = (settings: GameSettings) => void;
