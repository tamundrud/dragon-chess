import type Phaser from 'phaser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BattleAssetCoordinator } from '../game/animation/BattleAssetCoordinator';
import { resolveCaptureAssets } from '../game/animation/captureAssets';
import { deferredArt } from '../game/animation/deferredArt';
import { frameKnight } from '../game/animation/knightAssets';
import { SettingsStore } from '../settings/SettingsStore';
import { AttackScene } from '../game/scenes/AttackScene';
import { frameFireworm } from '../game/animation/firewormAssets';
import { pawnAtlas } from '../game/animation/pawnAssets';
import type { AttackContext } from '../game/animation/attackTypes';

function capture(attacker: string, defender: string, details: Partial<AttackContext> = {}) {
  return resolveCaptureAssets({
    attackerCharacterId: attacker, defenderCharacterId: defender, attackDefinitionId: 'generic_strike',
    moveFrom: 'e4', moveTo: 'd5', ...details,
  }, { presentation: 'board', reducedMotion: false });
}
const pawn = capture('viking_warrior', 'rival_generic', {
  attackDefinitionId: 'hooligan_shield_skid', defenderColor: 'b', defenderPieceType: 'p',
});

describe('illustrated dependencies', () => {
  it('uses the moved identity, defender class and faction, and adds the arena only when selected', () => {
    const context: AttackContext = {
      attackerCharacterId: 'driller_dragon', defenderCharacterId: 'viking_warrior',
      defenderColor: 'w', defenderPieceType: 'p', moveFrom: 'c6', moveTo: 'd4', attackDefinitionId: 'driller_charge',
    };
    expect(resolveCaptureAssets(context, { presentation: 'arena', reducedMotion: false })).toEqual({
      drawables: ['fireworm-cove', 'knight-hooligan', 'knight-driller_dragon'], images: [],
    });
    expect(resolveCaptureAssets({ ...context, defenderPieceType: 'q' }, { presentation: 'board', reducedMotion: false }).drawables).toEqual(['knight-driller_dragon']);
    expect(capture('one_eye', 'killer', { defenderColor: 'w', defenderPieceType: 'b' }).images).toEqual([]);
    expect(capture('one_eye', 'driller_dragon').drawables).toEqual([
      'knight-driller_dragon', 'knight-one_eye', 'knight-one_eye-1', 'knight-one_eye-2',
    ]);
    expect(capture('poisonous_piffleworm', 'fireworm').drawables).toEqual([
      'fireworm-ready', 'knight-poisonous_piffleworm', 'knight-piffle-release',
    ]);
  });

  it.each(['fireworm', 'killer', 'hookfang'])('omits unused flames for reduced-motion %s', attacker => {
    const assets = resolveCaptureAssets({
      attackerCharacterId: attacker, defenderCharacterId: 'rival_generic', attackDefinitionId: 'generic_strike',
      moveFrom: 'e4', moveTo: 'd5',
    }, { presentation: 'board', reducedMotion: true });
    expect(assets.drawables).not.toContain('fireworm-sheet');
    expect(assets.drawables).toContain('fireworm-raider');
  });

  it('distinguishes shared defenders, poses and effects across families', () => {
    expect(capture('fireworm', 'flamehuffer').drawables).toEqual([
      'flamehuffer', 'fireworm-ready', 'fireworm-breath', 'fireworm-proud', 'fireworm-sheet',
    ]);
    expect(capture('killer', 'viking_warrior').drawables).toEqual(['knight-hooligan', 'fireworm-sheet']);
    expect(capture('hookfang', 'rival_generic').drawables).toEqual(['fireworm-raider', 'fireworm-sheet']);
    expect(capture('mogadon', 'fireworm').drawables).toEqual(['fireworm-ready']);
    expect(capture('hiccup', 'hairy_scary_librarian').images.map(i => i.key)).toEqual([
      'bishop-hiccup-ready', 'bishop-hiccup-action', 'bishop-hiccup-proud', 'bishop-hiccup-release',
      'bishop-hiccup-glider', 'batch5-hairy_scary_librarian-ready',
    ]);
    expect(pawn.images).toMatchObject([
      { key: 'pawn-meathead', optional: true, timeoutMs: 1000 }, { key: 'pawn-hooligan', timeoutMs: 4000 },
    ]);
    expect(pawn.images[0].fallback).toBe('fireworm-raider');
    expect(pawn.drawables).toEqual([]);
  });
});

function fixture() {
  vi.useFakeTimers();
  const keys = new Set(['fireworm-raider']);
  const images: FakeImage[] = [];
  class FakeImage {
    src = '';
    fetchPriority = '';
    naturalWidth = 1536;
    naturalHeight = 1024;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    removeAttribute() { this.src = ''; }
    constructor() { images.push(this); }
  }
  vi.stubGlobal('Image', FakeImage);
  const install = vi.fn((key: string) => keys.add(key));
  const scene = { textures: { exists: (key: string) => keys.has(key), addImage: install, addSpriteSheet: install } };
  const assets = new BattleAssetCoordinator(scene as unknown as Phaser.Scene);
  return { keys, images, assets, install };
}
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('scene battle requests', () => {
  it('never retries missing startup artwork during a capture', () => {
    const { assets, images } = fixture();
    const done = vi.fn();
    assets.ensureReady(capture('fireworm', 'killer'), done);
    expect(done).toHaveBeenCalledWith(false);
    expect(images).toHaveLength(0);
  });

  it.each([true, false])('requires the raider only when Meathead is unavailable (atlas success %s)', ok => {
    const { assets, images, keys } = fixture();
    keys.delete('fireworm-raider');
    const done = vi.fn();
    assets.ensureReady(pawn, done);
    images[1].onload!();
    if (ok) images[0].onload!();
    else vi.advanceTimersByTime(1000);
    expect(done.mock.calls).toEqual([[ok]]);
  });

  it('rejects an undersized cached knight before loading a defender and can prepare a repaired sheet', () => {
    const source = { width: 100, height: 724 };
    const frames = new Set<string>();
    const texture = { getSourceImage: () => source, has: (id: string) => frames.has(id), add: (id: string) => frames.add(id) };
    const textures = { exists: (key: string) => key === 'knight-driller_dragon', get: () => texture };
    const coordinator = new BattleAssetCoordinator({ textures } as unknown as Phaser.Scene);
    const done = vi.fn();
    coordinator.prepareRig();
    coordinator.ensureReady(capture('driller_dragon', 'hiccup'), done);
    expect(done.mock.calls).toEqual([[false]]);
    expect(frames.size).toBe(0);
    source.width = 2172;
    coordinator.prepareRig();
    coordinator.ensureReady(capture('driller_dragon', 'hookfang'), done);
    expect(done.mock.calls).toEqual([[false], [true]]);
    expect([...frames]).toEqual(['0', '1', '2']);
  });

  it('promotes a shared source, aborts unrelated work and rejects late stale errors', () => {
    const { assets, images, install } = fixture();
    const ready = vi.fn();
    const first = assets.prefetch({ drawables: ['fireworm-ready', 'fireworm-cove'], images: [] });
    const [cove, pose] = images;
    const late = cove.onerror!;
    expect(pose.fetchPriority).toBe('low');
    assets.prefetch({ drawables: ['knight-hooligan'], images: [] }, true);
    assets.ensureReady({ drawables: ['fireworm-ready'], images: [] }, ready);
    first();
    late();
    expect(images).toHaveLength(2);
    expect(cove.src).toBe('');
    expect(pose.fetchPriority).toBe('auto');
    expect(ready).not.toHaveBeenCalled();
    pose.naturalHeight = pose.naturalWidth = 1254;
    pose.onload!();
    expect(install).toHaveBeenCalledOnce();
    expect(ready.mock.calls).toEqual([[true]]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('retries failed, malformed and stalled deferred images with a fresh capture deadline', () => {
    const { assets, images } = fixture();
    const ready = vi.fn();
    const request = { drawables: ['fireworm-ready'], images: [] };
    assets.prefetch(request);
    vi.advanceTimersByTime(19000);
    assets.ensureReady(request, ready);
    vi.advanceTimersByTime(19999);
    expect(ready).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    assets.ensureReady(request, ready);
    images[1].onerror!();
    assets.ensureReady(request, ready);
    images[2].onload!();
    assets.ensureReady(request, ready);
    images[3].naturalHeight = images[3].naturalWidth = 1254;
    images[3].onload!();
    expect(ready.mock.calls).toEqual([[false], [false], [false], [true]]);
  });

  it('settles a thrown texture installation and allows a retry', () => {
    const { assets, images, install } = fixture();
    const ready = vi.fn();
    install.mockImplementationOnce(() => { throw Error('upload failed'); });
    assets.ensureReady(pawn, ready);
    images[1].onload!();
    expect(ready.mock.calls).toEqual([[false]]);
    expect(vi.getTimerCount()).toBe(0);
    assets.ensureReady(pawn, ready);
    images[2].onload!();
    images[3].onload!();
    expect(ready.mock.calls).toEqual([[false], [true]]);
  });

  it.each(['board', 'arena'] as const)('keeps Fireworm transfers across a b5 pawn selection in %s', presentation => {
    const { assets, images } = fixture();
    const scene = new AttackScene();
    Object.assign(scene, { assets });
    const settings = SettingsStore.getInstance();
    settings.update({ attackPresentation: presentation });
    try {
      scene.warmMovedPiece('fireworm');
      scene.warmCapture({
        moveFrom: 'b5', moveTo: 'a4', attackDefinitionId: 'meathead_shoulder_bump',
        attackerCharacterId: 'rival_generic', defenderCharacterId: 'viking_warrior',
        defenderPieceType: 'p', defenderColor: 'w',
      });
      scene.warmMovedPiece('fireworm');
      expect(images).toHaveLength(presentation === 'arena' ? 4 : 3);
      expect(images.every(image => image.src.includes('/art/fireworm/'))).toBe(true);
      assets.destroy();
    } finally {
      settings.reset();
    }
  });

  it('keeps a selected rook warm beyond one second but preserves the active pawn budget', () => {
    const { assets, images } = fixture();
    const scene = new AttackScene();
    Object.assign(scene, { assets });
    const context: AttackContext = {
      moveFrom: 'g5', moveTo: 'h6', attackDefinitionId: 'hooligan_shield_skid',
      attackerCharacterId: 'viking_warrior', defenderCharacterId: 'common_or_garden',
      defenderPieceType: 'r', defenderColor: 'b',
    };
    scene.warmCapture(context);
    vi.advanceTimersByTime(1100);
    expect(images.map(image => image.src)).toEqual(['/art/batch4/common_or_garden-ready.webp']);
    const ready = vi.fn();
    assets.ensureReady(resolveCaptureAssets(context, { reducedMotion: false }), ready);
    expect(images).toHaveLength(2);
    images[1].onload!();
    vi.advanceTimersByTime(999);
    expect(ready).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(ready).toHaveBeenCalledWith(true);
    expect(images[0].src).toBe('');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('gives a late required consumer its own four seconds', () => {
    const { assets, images } = fixture();
    const done = vi.fn();
    assets.prefetch(pawn);
    vi.advanceTimersByTime(900);
    assets.ensureReady({ drawables: [], images: [pawnAtlas('meathead')] }, done);
    vi.advanceTimersByTime(3999);
    expect(done).not.toHaveBeenCalled();
    expect(images).toHaveLength(2);
    vi.advanceTimersByTime(1);
    expect(done.mock.calls).toEqual([[false]]);
  });

  it('shares overlapping prefetch and capture work, releases independently and reuses textures synchronously', () => {
    const { assets, images, install } = fixture();
    const ready = vi.fn();
    const cancel = assets.prefetch(pawn);
    assets.ensureReady(pawn, ready);
    expect(images).toHaveLength(2);
    cancel();
    images[1].onload!();
    expect(ready).not.toHaveBeenCalled();
    images[0].onload!();
    expect(ready).toHaveBeenCalledWith(true);
    assets.ensureReady(pawn, ready);
    expect(ready).toHaveBeenCalledTimes(2);
    expect(install).toHaveBeenCalledTimes(2);
    expect(images).toHaveLength(2);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('preserves the slower Hooligan fallback without cancelling another consumer of Meathead', () => {
    const { assets, images, keys } = fixture();
    const fallback = vi.fn(), required = vi.fn();
    assets.ensureReady(pawn, fallback);
    assets.ensureReady({ drawables: [], images: [pawnAtlas('meathead')] }, required);
    images[1].onload!();
    vi.advanceTimersByTime(999);
    expect(fallback).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(fallback).toHaveBeenCalledWith(true);
    expect(keys.has('pawn-meathead')).toBe(false);
    expect(required).not.toHaveBeenCalled();
    images[0].onload!();
    expect(required).toHaveBeenCalledWith(true);
    expect(fallback).toHaveBeenCalledOnce();
    expect(images).toHaveLength(2);
  });

  it('deduplicates a ready pose shared by a defender and a full attacker load', () => {
    const { assets, images } = fixture();
    const cancel = assets.prefetch(capture('mogadon', 'toothless'));
    const ready = vi.fn();
    assets.ensureReady(capture('toothless', 'common_or_garden'), ready);
    expect(images.filter(i => i.src.endsWith('toothless-ready.webp'))).toHaveLength(1);
    cancel();
    images.filter(i => i.src).forEach(i => i.onload!());
    expect(ready).toHaveBeenCalledWith(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('retries errors, invalid atlases and timeouts, ignoring abandoned completions', () => {
    const { assets, images, install } = fixture();
    const ready = vi.fn();
    const request = { drawables: [], images: [pawnAtlas('hooligan')] };
    assets.ensureReady(request, ready);
    const late = images[0].onload!;
    images[0].onerror!();
    assets.ensureReady(request, ready);
    images[1].naturalWidth = 1;
    images[1].onload!();
    assets.ensureReady(request, ready);
    vi.advanceTimersByTime(4000);
    assets.ensureReady(request, ready);
    late();
    expect(install).not.toHaveBeenCalled();
    images[3].onload!();
    expect(ready.mock.calls).toEqual([[false], [false], [false], [true]]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('invalidates saved handlers before a new capture and permanently on destruction', () => {
    const { assets, images, install } = fixture();
    const ready = vi.fn();
    assets.ensureReady(pawn, ready);
    const late = images[1].onload!;
    assets.cancel();
    assets.ensureReady(pawn, ready);
    late();
    const error = images[2].onerror!, load = images[3].onload!;
    assets.destroy();
    assets.destroy();
    error();
    load();
    assets.ensureReady(pawn, ready);
    expect(images).toHaveLength(4);
    expect(images.every(i => !i.src && !i.onload && !i.onerror)).toBe(true);
    expect(install).not.toHaveBeenCalled();
    expect(ready).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('gameplay preparation', () => {
  it('gates only on rig and keeps all twelve unique sources across both stages', () => {
    const list = new Map<string, string>();
    const image = vi.fn((key: string, url: string) => list.set(key, url));
    const load = { image, list, maxParallelDownloads: 4 };
    const scene = new AttackScene();
    Object.assign(scene, { load });
    expect(scene.isPresentationReady()).toBe(false);
    scene.preload();
    expect(scene.isPresentationReady()).toBe(false);
    expect(load.maxParallelDownloads).toBeGreaterThanOrEqual(list.size);
    expect(image.mock.calls).toEqual([['fireworm-sheet', '/art/fireworm/rig.png']]);
    for (const {key, url} of deferredArt) image(key, url);
    expect(image.mock.calls.map(([key]) => key)).toEqual([
      'fireworm-sheet', 'fireworm-cove', 'fireworm-ready', 'fireworm-breath', 'fireworm-proud', 'flamehuffer',
      'knight-piffle-release', 'knight-hooligan', 'knight-windwalker', 'knight-one_eye',
      'knight-driller_dragon', 'knight-poisonous_piffleworm',
    ]);
    expect(new Set(image.mock.calls.map(([, url]) => url)).size).toBe(12);
  });

  it.each([
    ['one_eye', 2172, 724, 780, 1510, 1534, 480],
    ['windwalker', 2167, 725, 770, 1535, 1540, 550],
  ] as const)('extracts only %s and reuses its measured cuts', (id, width, height, left, boundary, right, split) => {
    const source = { width, height };
    const keys = new Set([`knight-${id}`]);
    const frames = new Set<string>();
    const add = vi.fn((key: string) => frames.add(key));
    const drawImage = vi.fn();
    const textures = {
      exists: (key: string) => keys.has(key),
      get: vi.fn(() => ({ getSourceImage: () => source, has: (key: string) => frames.has(key), add })),
      createCanvas: vi.fn((key: string) => {
        keys.add(key);
        return { getContext: () => ({ drawImage }), refresh: vi.fn() };
      }),
    };
    const scene = { textures } as unknown as Phaser.Scene;
    expect(frameKnight(scene, 'driller_dragon')).toBe(false);
    expect(frameKnight(scene, id)).toBe(true);
    expect(frameKnight(scene, id)).toBe(true);
    expect(textures.get.mock.calls).toEqual([[`knight-${id}`], [`knight-${id}`]]);
    expect(add).toHaveBeenCalledTimes(3);
    expect(add).toHaveBeenCalledWith('0', 0, 0, 0, left, height);
    expect(textures.createCanvas).toHaveBeenCalledTimes(2);
    expect(drawImage).toHaveBeenCalledTimes(4);
    expect(drawImage).toHaveBeenCalledWith(source, right, split, width-right, height-split,
      right-boundary, split, width-right, height-split);
  });

  it('discards a partially drawn canvas before retrying a cached sheet', () => {
    const keys = new Set(['knight-one_eye', 'fireworm-raider']);
    const drawImage = vi.fn().mockImplementationOnce(() => { throw Error('canvas exhausted'); });
    const textures = {
      exists: (key: string) => keys.has(key),
      remove: (key: string) => keys.delete(key),
      get: () => ({ getSourceImage: () => ({width:2172, height:724}), has: () => true }),
      createCanvas: (key: string) => {
        keys.add(key);
        return { getContext: () => ({drawImage}), refresh: vi.fn() };
      },
    };
    const coordinator = new BattleAssetCoordinator({ textures } as unknown as Phaser.Scene);
    const ready = vi.fn();
    const attack = capture('one_eye', 'rival_generic');
    coordinator.ensureReady(attack, ready);
    expect(keys.has('knight-one_eye-1')).toBe(false);
    coordinator.ensureReady(attack, ready);
    expect(ready.mock.calls).toEqual([[false], [true]]);
    expect(drawImage).toHaveBeenCalledTimes(5);
  });

  it('retains the shared flame and raider cuts and ignores a missing rig', () => {
    const keys = new Set<string>();
    const drawImage = vi.fn(), add = vi.fn(), raider = vi.fn();
    const textures = {
      exists: (key: string) => keys.has(key),
      get: vi.fn(() => ({ getSourceImage: () => ({width:1536, height:1024}), has: () => false, add })),
      createCanvas: () => ({ getContext: () => ({drawImage}), add: raider, refresh: vi.fn() }),
    };
    const scene = { textures } as unknown as Phaser.Scene;
    frameFireworm(scene);
    expect(textures.get).not.toHaveBeenCalled();
    keys.add('fireworm-sheet');
    frameFireworm(scene);
    expect(add).toHaveBeenCalledWith('flame', 0, 1080, 570, 456, 350);
    expect(raider).toHaveBeenCalledWith('defender', 0, 0, 0, 545, 515);
    expect(drawImage).toHaveBeenCalledTimes(3);
  });
});
