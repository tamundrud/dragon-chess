import { afterEach, expect, it, vi } from 'vitest';
import { SettingsStore } from '../../settings/SettingsStore';
import { AudioController } from './AudioController';
import { audioIds } from './cues';

afterEach(() => {
  vi.restoreAllMocks();
  SettingsStore.getInstance().reset();
});

it('leaves the crown cue to the finale after the mate signal', () => {
  const audio = new AudioController();
  const play = vi.spyOn(audio, 'playSound');
  audio.playResult('mate');
  expect(play.mock.calls).toEqual([['mate', 'result']]);
});

it.each([
  ['w', false, 'victory_w'], ['b', false, 'victory_b'],
  ['w', true, 'victory_w_fast'], ['b', true, 'victory_b_fast'],
] as const)('plays the packaged mix for %s (fast=%s)', (winner, fast, cue) => {
  const audio = new AudioController();
  const play = vi.spyOn(audio, 'playSound');
  audio.playFinale(winner, fast);
  expect(play.mock.calls).toEqual([[cue, 'result']]);
  expect(audioIds().has(cue)).toBe(true);
});

it('preloads only the current in-game pair and skips static playback', () => {
  const store = SettingsStore.getInstance();
  const audio = new AudioController();
  const preload = vi.spyOn(audio, 'preload');
  const mixes = () => preload.mock.lastCall?.[0].filter(id => id.startsWith('victory'));
  const destroy = audio.start();
  try {
    audio.setScreen('game');
    expect(mixes()).toEqual(['victory_w', 'victory_b']);
    store.update({ animationMode: 'fast' });
    expect(mixes()).toEqual(['victory_w_fast', 'victory_b_fast']);
    store.update({ reducedMotion: true });
    expect(mixes()).toEqual([]);
    store.update({ animationMode: 'instant', reducedMotion: false });
    expect(mixes()).toEqual([]);
    store.update({ animationMode: 'normal', animationEnabled: false });
    expect(mixes()).toEqual([]);
    store.update({ animationEnabled: true });
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    vi.spyOn(window, 'matchMedia').mockReturnValue({ ...media, matches: true });
    store.update({ reducedMotion: false });
    expect(mixes()).toEqual([]);
    vi.mocked(window.matchMedia).mockRestore();
    audio.setScreen('menu');
    expect(mixes()).toEqual([]);
  } finally {
    destroy();
  }
});
