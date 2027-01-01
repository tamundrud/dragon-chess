/// <reference types="vite/client" />
import type { PieceColor } from '../../chess/chessTypes';
import { SettingsStore } from '../../settings/SettingsStore';
import { boardCues, finaleCues, loops } from './cues';

type Group = 'board' | 'capture' | 'result' | 'music' | 'ambience';

interface Voice {
  source: AudioBufferSourceNode;
  gain: GainNode;
  group: Group;
  start: number;
}

const MAX_DECODED_BYTES = 8 * 1024 * 1024;
const MAX_EFFECT_VOICES = 8;
const FADE = 0.035;

export class AudioController {
  private static instance: AudioController;
  private context?: AudioContext;
  private effects?: GainNode;
  private background?: GainNode;
  private duck?: GainNode;
  private unsubscribe?: () => void;
  private settings = SettingsStore.getInstance().get();
  private screen: 'menu' | 'game' = 'menu';
  private voices = new Map<string, Voice>();
  private buffers = new Map<string, AudioBuffer>();
  private decoding = new Map<string, Promise<AudioBuffer | undefined>>();
  private retryAfter = new Map<string, number>();
  private ambience?: string;
  private lastBoardCue = -Infinity;
  private alternate = { select: false, move: false };
  private loopGeneration = 0;

  public static getInstance(): AudioController {
    return this.instance ??= new AudioController();
  }

  public start(): () => void {
    window.addEventListener('pointerup', this.unlock, true);
    window.addEventListener('keydown', this.unlock, true);
    window.addEventListener('click', this.unlock, true);
    document.addEventListener('visibilitychange', this.handleVisibility);
    this.unsubscribe = SettingsStore.getInstance().subscribe(settings => {
      this.settings = settings;
      this.applyMix();
      if (settings.effectsMuted || settings.effectsVolume === 0) this.stopEffects();
      else this.preload(this.gameCues());
      this.syncLoops();
    });
    return () => this.destroy();
  }

  public setScreen(screen: 'menu' | 'game'): void {
    if (this.screen === screen) return;
    this.screen = screen;
    this.preload(this.gameCues());
    this.syncLoops();
  }

  private unlock = (event: Event): void => {
    if (!event.isTrusted || document.hidden || !this.unsubscribe) return;
    if (event instanceof KeyboardEvent && event.repeat) return;
    try {
      const context = this.context ?? this.openContext();
      if (context.state === 'running') {
        this.warmAudio();
        return;
      }
      void context.resume().then(() => {
        if (this.context === context && context.state === 'running') this.warmAudio();
      }).catch(() => {});
    } catch {
      // Browser permission or device output can be unavailable. The next gesture can retry.
    }
  };

  private openContext(): AudioContext {
    let context: AudioContext;
    try {
      context = new AudioContext({ sampleRate: 44100 });
    } catch {
      context = new AudioContext();
    }
    this.context = context;
    this.effects = context.createGain();
    this.background = context.createGain();
    this.duck = context.createGain();
    this.effects.connect(context.destination);
    this.background.connect(this.duck).connect(context.destination);
    context.addEventListener('statechange', this.handleContextState);
    this.applyMix();
    if (context.state === 'running') this.warmAudio();
    return context;
  }

  private handleContextState = (): void => {
    if (this.context?.state === 'running') {
      this.warmAudio();
    } else {
      this.stopEffects();
      this.syncLoops();
    }
  };

  private warmAudio(): void {
    if (document.hidden) return;
    this.preload(this.gameCues());
    this.syncLoops();
  }

  // Pin only the active speed so capture effects still fit alongside both loops.
  private gameCues(): readonly string[] {
    const { animationEnabled, animationMode, reducedMotion } = this.settings;
    if (this.screen !== 'game' || !animationEnabled || reducedMotion || animationMode === 'instant'
      || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return boardCues;
    return [...boardCues, ...Object.values(finaleCues[animationMode])];
  }

  private handleVisibility = (): void => {
    if (document.hidden) this.stopEffects();
    this.syncLoops();
  };

  private applyMix(): void {
    if (!this.context || !this.effects || !this.background) return;
    const now = this.context.currentTime;
    this.effects.gain.setTargetAtTime(this.settings.effectsMuted ? 0 : this.settings.effectsVolume, now, .012);
    this.background.gain.setTargetAtTime(this.settings.musicMuted ? 0 : this.settings.musicVolume, now, .012);
  }

  public preload(ids: readonly string[]): void {
    if (!this.context || this.settings.effectsMuted || this.settings.effectsVolume <= 0) return;
    for (const id of ids) void this.load(id);
  }

  private load(id: string): Promise<AudioBuffer | undefined> {
    const context = this.context;
    const cached = this.buffers.get(id);
    if (cached) return Promise.resolve(cached);
    const pending = this.decoding.get(id);
    if (pending) return pending;
    if (!context || Date.now() < (this.retryAfter.get(id) ?? 0)) return Promise.resolve(undefined);

    const request = fetch(`${import.meta.env.BASE_URL}assets/audio/${id}.mp3`).then(response => {
      if (!response.ok) {
        if (this.context === context && (response.status === 404 || response.status === 410)) {
          this.retryAfter.set(id, Infinity);
        }
        throw new Error('Audio unavailable');
      }
      return response.arrayBuffer();
    }).then(bytes => {
      // Keep decoded assets within the same budget if a browser uses a high native output rate.
      const decoder = context.sampleRate > 48000 ? new OfflineAudioContext(1, 1, 44100) : context;
      return decoder.decodeAudioData(bytes);
    }).then(buffer => {
      if (this.context !== context) return undefined;
      const size = (audio: AudioBuffer) => audio.length * audio.numberOfChannels * 4;
      let bytes = [...this.buffers.values()].reduce((sum, audio) => sum + size(audio), size(buffer));
      const pinned = this.gameCues();
      for (const [key, audio] of this.buffers) {
        if (bytes <= MAX_DECODED_BYTES) break;
        if (this.voices.has(key) || pinned.includes(key)) continue;
        this.buffers.delete(key);
        bytes -= size(audio);
      }
      if (bytes > MAX_DECODED_BYTES) return undefined;
      this.retryAfter.delete(id);
      this.buffers.set(id, buffer);
      return buffer;
    }).catch(() => {
      if (this.context === context && this.retryAfter.get(id) !== Infinity) {
        this.retryAfter.set(id, Date.now() + 2000);
      }
      return undefined;
    }).finally(() => {
      if (this.context === context) this.decoding.delete(id);
    });
    this.decoding.set(id, request);
    return request;
  }

  public playSound(id: string, group: Group = 'board', limit?: number, delay = 0): void {
    const context = this.context;
    if (context?.state !== 'running' || document.hidden || this.settings.effectsMuted || !this.settings.effectsVolume) return;
    const buffer = this.buffers.get(id);
    if (!buffer) {
      void this.load(id);
      return;
    }
    if (id === 'select' || id === 'select_alt') {
      if (context.currentTime - this.lastBoardCue < .045) return;
      this.lastBoardCue = context.currentTime;
    }
    const effects = [...this.voices.entries()].filter(([, voice]) => voice.group !== 'music' && voice.group !== 'ambience');
    if (effects.length >= MAX_EFFECT_VOICES) {
      const expendable = effects.find(([, voice]) => voice.group === 'board');
      if (!expendable) return;
      this.stopVoice(...expendable);
    }
    this.play(id, buffer, group, limit, delay);
    if (id.endsWith('_hit') || group === 'result') this.duckMusic(delay, group === 'result' ? buffer.duration : .24);
  }

  public playBoardCue(id: 'select' | 'move'): void {
    this.alternate[id] = !this.alternate[id];
    this.playSound(this.alternate[id] ? id : `${id}_alt`);
  }

  public playResult(status: 'check' | 'mate'): void {
    this.stopGroup('result');
    this.playSound(status, 'result');
  }

  public playFinale(winner: PieceColor, fast: boolean): void {
    this.playSound(finaleCues[fast ? 'fast' : 'normal'][winner], 'result');
  }

  public stopFinale(): void {
    this.stopGroup('result');
    this.restoreMusic();
  }

  public stopCapture(): void {
    this.stopGroup('capture');
    this.restoreMusic();
  }

  public stopBreath(): void {
    for (const id of ['flame', 'killer_flame']) {
      const voice = this.voices.get(id);
      if (voice) this.stopVoice(id, voice);
    }
  }

  public stopEffects(): void {
    this.stopGroup('board');
    this.stopGroup('capture');
    this.stopFinale();
  }

  private restoreMusic(): void {
    if (!this.context || !this.duck) return;
    const now = this.context.currentTime;
    this.duck.gain.cancelScheduledValues(now);
    this.duck.gain.setTargetAtTime(1, now, .05);
  }

  private duckMusic(delay: number, duration: number): void {
    if (!this.context || !this.duck) return;
    const now = this.context.currentTime + delay;
    this.duck.gain.cancelScheduledValues(now);
    this.duck.gain.setTargetAtTime(.71, now, .02);
    this.duck.gain.setTargetAtTime(1, now + duration, .13);
  }

  private play(id: string, buffer: AudioBuffer, group: Group, limit?: number, delay = 0): void {
    const context = this.context;
    const loop = group === 'music' || group === 'ambience';
    const bus = loop ? this.background : this.effects;
    if (!context || !bus) return;

    const previous = this.voices.get(id);
    if (previous) this.stopVoice(id, previous);
    const source = context.createBufferSource();
    const gain = context.createGain();
    const start = context.currentTime + delay;
    const voice = { source, gain, group, start };
    source.buffer = buffer;
    source.loop = loop;
    source.connect(gain).connect(bus);
    source.addEventListener('ended', () => {
      if (this.voices.get(id) === voice) this.voices.delete(id);
      source.disconnect();
      gain.disconnect();
    }, { once: true });
    this.voices.set(id, voice);
    if (loop) {
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(1, start + .18);
    }
    source.start(start);
    if (limit && limit < buffer.duration) {
      const end = start + limit;
      gain.gain.setValueAtTime(1, Math.max(start, end - FADE));
      gain.gain.linearRampToValueAtTime(0, end);
      source.stop(end);
    }
  }

  private stopGroup(group: Group): void {
    for (const [id, voice] of this.voices) {
      if (voice.group === group) this.stopVoice(id, voice);
    }
  }

  private stopVoice(id: string, voice: Voice): void {
    if (!this.context) return;
    const now = this.context.currentTime;
    const immediate = voice.start > now || this.context.state !== 'running' || document.hidden;
    const fade = voice.group === 'music' || voice.group === 'ambience' ? .16 : FADE;
    const gain = voice.gain.gain;
    if (typeof gain.cancelAndHoldAtTime === 'function') {
      gain.cancelAndHoldAtTime(now);
    } else {
      const value = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(value, now);
    }
    gain.linearRampToValueAtTime(0, now + fade);
    voice.source.stop(immediate ? now : now + fade);
    this.voices.delete(id);
  }

  private syncLoops(): void {
    const generation = ++this.loopGeneration;
    const allowed = this.context?.state === 'running' && !document.hidden &&
      !this.settings.musicMuted && this.settings.musicVolume > 0;
    const music = allowed && this.settings.musicEnabled;
    const ambience = allowed && this.settings.ambienceEnabled
      ? this.screen === 'menu' ? loops.menu : loops.game
      : undefined;
    if (!music) this.stopGroup('music');
    if (this.ambience !== ambience) this.stopGroup('ambience');
    this.ambience = ambience;
    const begin = (id: string, group: 'music' | 'ambience') => {
      if (this.voices.has(id)) return;
      void this.load(id).then(buffer => {
        if (buffer && generation === this.loopGeneration && !this.voices.has(id)) this.play(id, buffer, group);
      });
    };
    if (music) begin(loops.music, 'music');
    if (ambience) begin(ambience, 'ambience');
  }

  private destroy(): void {
    window.removeEventListener('pointerup', this.unlock, true);
    window.removeEventListener('keydown', this.unlock, true);
    window.removeEventListener('click', this.unlock, true);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    const context = this.context;
    ++this.loopGeneration;
    this.voices.clear();
    this.buffers.clear();
    this.decoding.clear();
    this.retryAfter.clear();
    this.ambience = undefined;
    this.lastBoardCue = -Infinity;
    this.screen = 'menu';
    context?.removeEventListener('statechange', this.handleContextState);
    this.context = undefined;
    this.effects = this.background = this.duck = undefined;
    if (context) void context.close().catch(() => {});
  }
}
