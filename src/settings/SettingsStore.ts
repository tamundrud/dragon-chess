import { GameSettings, SettingsListener } from './settingsTypes';

const STORAGE_KEY = 'dragon_chess_settings_v1';

const DEFAULT_SETTINGS: GameSettings = {
  attackPresentation: 'board',
  animationEnabled: true,
  animationMode: 'normal',
  reducedMotion: false,
  effectsMuted: false,
  effectsVolume: 0.8,
  musicMuted: false,
  musicVolume: 0.45,
  musicEnabled: false,
  ambienceEnabled: false,
};

function clampVolume(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback;
}

function settingFlag(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

export class SettingsStore {
  private static instance: SettingsStore;
  private settings: GameSettings;
  private listeners: Set<SettingsListener> = new Set();

  private constructor() {
    this.settings = this.loadFromStorage();
  }

  public static getInstance(): SettingsStore {
    if (!SettingsStore.instance) {
      SettingsStore.instance = new SettingsStore();
    }
    return SettingsStore.instance;
  }

  private loadFromStorage(): GameSettings {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && typeof parsed === 'object') {
            return {
              attackPresentation: parsed.attackPresentation === 'arena' ? 'arena' : DEFAULT_SETTINGS.attackPresentation,
              animationMode: parsed.animationMode === 'fast' || parsed.animationMode === 'instant'
                ? parsed.animationMode : DEFAULT_SETTINGS.animationMode,
              animationEnabled: settingFlag(parsed.animationEnabled, DEFAULT_SETTINGS.animationEnabled),
              reducedMotion: settingFlag(parsed.reducedMotion, DEFAULT_SETTINGS.reducedMotion),
              effectsMuted: settingFlag(parsed.effectsMuted, settingFlag(parsed.mute, DEFAULT_SETTINGS.effectsMuted)),
              effectsVolume: clampVolume(parsed.effectsVolume, clampVolume(parsed.volume, DEFAULT_SETTINGS.effectsVolume)),
              musicMuted: settingFlag(parsed.musicMuted, DEFAULT_SETTINGS.musicMuted),
              musicVolume: clampVolume(parsed.musicVolume, DEFAULT_SETTINGS.musicVolume),
              musicEnabled: settingFlag(parsed.musicEnabled, DEFAULT_SETTINGS.musicEnabled),
              ambienceEnabled: settingFlag(parsed.ambienceEnabled, DEFAULT_SETTINGS.ambienceEnabled),
            };
          }
        }
      }
    } catch (e) {
      console.warn('Failed to load settings from localStorage:', e);
    }
    return { ...DEFAULT_SETTINGS };
  }

  private saveToStorage(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
      }
    } catch (e) {
      console.warn('Failed to save settings to localStorage:', e);
    }
  }

  public get(): GameSettings {
    return { ...this.settings };
  }

  public update(partial: Partial<GameSettings>): void {
    this.settings = {
      ...this.settings,
      ...partial,
      effectsVolume: clampVolume(partial.effectsVolume, this.settings.effectsVolume),
      musicVolume: clampVolume(partial.musicVolume, this.settings.musicVolume),
    };
    this.saveToStorage();
    this.notifyListeners();
  }

  public reset(): void {
    this.settings = { ...DEFAULT_SETTINGS };
    this.saveToStorage();
    this.notifyListeners();
  }

  public subscribe(listener: SettingsListener): () => void {
    this.listeners.add(listener);
    listener(this.get());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(): void {
    const snapshot = this.get();
    this.listeners.forEach((listener) => listener(snapshot));
  }
}
