import { EventEmitter } from 'node:events';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChessGameController } from '../chess/ChessGameController';
import { InputController } from '../game/input/InputController';
import { AttackDirector } from '../game/animation/AttackDirector';
import { AttackPresenter } from '../game/animation/attackTypes';
import { PhaserGameManager } from '../game/PhaserGameManager';
import { endings } from './terminalPositions';
import { AudioController } from '../game/audio/AudioController';
import { SettingsStore } from '../settings/SettingsStore';

// Mock only the Phaser host; use real manager, input, chess, and director.
vi.mock('../game/scenes/BoardScene', () => ({ BoardScene: class {} }));
vi.mock('../game/scenes/AttackScene', () => ({ AttackScene: class {} }));
vi.mock('phaser', () => ({ default: {
  AUTO: 0, Scale: { RESIZE: 0, CENTER_BOTH: 0 }, Core: { Events: { READY: 'ready' } },
  Scenes: { Events: { CREATE: 'create' } },
  Game: class {
    events = host.events;
    canvas = host.canvas;
    scale = { updateBounds: host.updateBounds, setParentSize: host.setParentSize };
    scene = {
      getScene: (key: string) => key === 'AttackScene'
        ? { stopWarming: host.stopWarming, warmCapture: host.warmCapture, warmMovedPiece: host.warmMovedPiece, isPresentationReady: () => host.presentationReady, events: host.attackEvents } : host.board,
      isSleeping: () => false, isActive: () => true,
      getScenes: () => [], stop: vi.fn(),
    };
    destroy = host.destroy;
  },
} }));
const host = vi.hoisted(() => ({
  events: null as unknown as EventEmitter,
  attackEvents: null as unknown as EventEmitter,
  presentationReady: true,
  board: null as unknown as {
    getInputController: () => InputController;
    updateBoardState: ReturnType<typeof vi.fn>;
    updateSelection: ReturnType<typeof vi.fn>;
  },
  destroy: vi.fn(),
  stopWarming: vi.fn(), warmCapture: vi.fn(), warmMovedPiece: vi.fn(),
  canvas: null as unknown as HTMLCanvasElement,
  updateBounds: vi.fn(),
  setParentSize: vi.fn(),
}));

describe('PhaserGameManager lifecycle', () => {
  const director = AttackDirector.getInstance();
  const managers: PhaserGameManager[] = [];
  let complete: () => void;
  let presenter: AttackPresenter;

  function mount(controller = new ChessGameController(), ready = true) {
    const input = new InputController();
    host.events = new EventEmitter();
    host.canvas = document.createElement('canvas');
    host.board = { getInputController: () => input, updateBoardState: vi.fn(), updateSelection: vi.fn() };
    const manager = new PhaserGameManager(controller);
    managers.push(manager);
    manager.init('test');
    if (ready) host.events.emit('ready');
    const move = (from: string, to: string) => {
      input.handleSquareSelect(from);
      input.handleSquareSelect(to);
    };
    return { manager, controller, input, move, events: host.events, board: host.board, canvas: host.canvas };
  }

  function capture() {
    const game = mount();
    game.move('e2', 'e4');
    game.move('d7', 'd5');
    game.move('e4', 'd5');
    expect(game.controller.isInputLocked()).toBe(true);
    return game;
  }

  beforeEach(() => {
    vi.useFakeTimers();
    host.presentationReady = true;
    host.attackEvents = new EventEmitter();
    SettingsStore.getInstance().reset();
    presenter = {
      playAttack: (_ctx, _def, _settings, _phase, callback) => { complete = callback; },
      skip: () => complete(), cleanup: vi.fn(),
    };
    director.registerPresenter(presenter);
    host.destroy.mockClear();
    host.updateBounds.mockReset();
  });

  afterEach(() => {
    managers.splice(0).forEach((manager) => manager.destroy());
    director.abort();
    director.unregisterPresenter(presenter);
    vi.useRealTimers();
  });

  function expectSilentBoard(game: ReturnType<typeof mount>, from: string, to: string) {
    host.warmCapture.mockClear();
    host.warmMovedPiece.mockClear();
    const sound = vi.spyOn(AudioController.getInstance(), 'playSound');
    const attack = vi.spyOn(director, 'startAttack');
    game.board.updateSelection.mockClear();
    game.board.updateBoardState.mockClear();
    try {
      game.move(from, to);
      expect(game.input.isLocked()).toBe(true);
      expect(game.board.updateSelection).not.toHaveBeenCalled();
      expect(game.board.updateBoardState).not.toHaveBeenCalled();
      expect(attack).not.toHaveBeenCalled();
      expect(sound).not.toHaveBeenCalled();
      expect(host.warmCapture).not.toHaveBeenCalled();
      expect(host.warmMovedPiece).not.toHaveBeenCalled();
    } finally {
      attack.mockRestore();
      sound.mockRestore();
    }
  }

  it('ignores selection and moves after repetition until Restart', () => {
    const game = mount();
    for (let cycle = 0; cycle < 2; cycle++) {
      game.move('g1', 'f3');
      game.move('g8', 'f6');
      game.move('f3', 'g1');
      game.move('f6', 'g8');
    }
    expect(game.controller.getStatus().status).toBe('threefold_repetition');
    expectSilentBoard(game, 'e2', 'e4');
    game.controller.reset();
    game.move('e2', 'e4');
    expect(game.controller.getTurn()).toBe('b');
  });

  it.each(endings)('blocks board feedback after %s', (status, fen, from, to, nextFrom, nextTo) => {
    const game = mount(new ChessGameController(fen));
    game.move(from, to);
    if (director.getState() !== 'idle') complete();
    expect(game.controller.getStatus().status).toBe(status);
    expectSilentBoard(game, nextFrom, nextTo);
  });

  it.each([...('abcdefgh')])('shares the faction capture across both pawns on file %s', file => {
    const neighbor = file === 'h' ? 'g' : String.fromCharCode(file.charCodeAt(0) + 1);
    const game = mount();
    game.move(`${file}2`, `${file}4`);
    game.move(`${neighbor}7`, `${neighbor}5`);
    game.move(`${file}4`, `${neighbor}5`);
    expect(director.getCurrentContext()).toMatchObject({
      attackerCharacterId: 'viking_warrior', attackDefinitionId: 'hooligan_shield_skid',
    });
    director.abort();
    game.controller.reset();
    game.move(`${neighbor}2`, `${neighbor}4`);
    game.move(`${file}7`, `${file}5`);
    game.move('g1', 'f3');
    game.move(`${file}5`, `${neighbor}4`);
    expect(director.getCurrentContext()).toMatchObject({
      attackerCharacterId: 'rival_generic', attackDefinitionId: 'meathead_shoulder_bump',
    });
  });

  it('preserves a non-pawn strike that shares the generic Meathead identity', () => {
    const game = mount(new ChessGameController('4k3/8/8/4r3/4P3/8/8/4K3 b - - 0 1'));
    game.move('e5', 'e4');
    expect(director.getCurrentContext()).toMatchObject({
      attackerCharacterId: 'rival_generic', attackDefinitionId: 'rival_strike',
    });
    director.skip();
    expect(game.controller.getPieceAt('e4')).toEqual({ type: 'r', color: 'b' });
  });

  it.each([
    { color: 'w', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', from: 'e5', to: 'd6', victim: 'd5', attack: 'hooligan_shield_skid' },
    { color: 'b', fen: '4k3/8/8/8/3Pp3/8/8/4K3 b - d3 0 1', from: 'e4', to: 'd3', victim: 'd4', attack: 'meathead_shoulder_bump' },
  ])('stages $color en passant from the captured square and commits once', ({ color, fen, from, to, victim, attack }) => {
    const game = mount(new ChessGameController(fen));
    const before = game.controller.getFen();
    game.move(from, to);
    expect(host.warmCapture).toHaveBeenLastCalledWith(director.getCurrentContext());
    expect(director.getCurrentContext()).toMatchObject({ moveTo: to, defenderSquare: victim, attackDefinitionId: attack });
    expect(game.controller.getFen()).toBe(before);
    const stale = complete;
    director.skip();
    stale();
    expect(game.controller.getPieceAt(to)).toEqual({ type: 'p', color });
    expect(game.controller.getPieceAt(victim)).toBeNull();
    game.controller.undo();
    expect(game.controller.getFen()).toBe(before);
  });

  it.each([
    ['4k2r/6P1/8/8/8/8/8/4K3 w - - 0 1', 'g7', 'h8', 'w', 'n', 'hooligan_shield_skid'],
    ['4k3/8/8/8/8/8/1p6/R3K3 b - - 0 1', 'b2', 'a1', 'b', 'q', 'meathead_shoulder_bump'],
  ] as const)('uses the pawn capture before placing the chosen promotion from %s', (fen, from, to, color, choice, attack) => {
    const game = mount(new ChessGameController(fen));
    const promote = vi.fn();
    game.manager.onPromotionRequired(promote);
    const before = game.controller.getFen();
    game.move(from, to);
    expect(promote).toHaveBeenCalledWith({ from, to }, color);
    expect(director.getState()).toBe('idle');
    game.manager.completePromotion(choice);
    expect(host.warmCapture).toHaveBeenLastCalledWith(director.getCurrentContext());
    expect(director.getCurrentContext()).toMatchObject({ isPromotion: true, attackDefinitionId: attack });
    expect(game.controller.getFen()).toBe(before);
    complete();
    expect(game.controller.getPieceAt(to)).toEqual({ type: choice, color });
    game.controller.undo();
    expect(game.controller.getFen()).toBe(before);
  });

  it.each([{ animationEnabled: false }, { animationMode: 'instant' as const }])(
    'skips speculative reply generation for %o', settings => {
      const game = mount();
      SettingsStore.getInstance().update(settings);
      game.move('a2', 'a4');
      game.move('b7', 'b5');
      const legal = vi.spyOn(game.controller, 'getLegalMoves');
      host.warmMovedPiece.mockClear();
      game.move('a1', 'a3');
      expect(legal).not.toHaveBeenCalledWith();
      expect(host.warmMovedPiece).not.toHaveBeenCalled();
    },
  );

  it('uses the exposed rook identity before the opponent selects a legal pawn capture', () => {
    const game = mount();
    game.move('g2', 'g4');
    game.move('h7', 'h5');
    game.move('g4', 'g5');
    host.warmCapture.mockClear();
    game.move('h8', 'h6');
    expect(host.warmCapture).toHaveBeenCalledWith(expect.objectContaining({
      moveFrom: 'g5', moveTo: 'h6', defenderCharacterId: 'common_or_garden',
    }));
  });

  it('stops speculative work on Undo and Restart and only warms legal captures', () => {
    const game = mount();
    host.warmCapture.mockClear();
    host.stopWarming.mockClear();
    game.move('g1', 'f3');
    expect(host.warmMovedPiece).toHaveBeenLastCalledWith('one_eye');
    expect(host.warmCapture).not.toHaveBeenCalled();
    expect(host.stopWarming).not.toHaveBeenCalled();
    game.controller.undo();
    expect(host.stopWarming).toHaveBeenCalledOnce();
    game.move('e2', 'e4');
    game.controller.reset();
    expect(host.stopWarming).toHaveBeenCalledTimes(2);
  });

  it('waits for the illustrated presentation before advertising readiness or accepting moves', () => {
    host.presentationReady = false;
    const game = mount();
    const ready = vi.fn(); game.manager.onReady(ready);
    game.move('e2', 'e4');
    expect(game.controller.getTurn()).toBe('w');
    expect(ready).not.toHaveBeenCalled();
    host.presentationReady = true; host.attackEvents.emit('create');
    expect(ready).toHaveBeenCalledTimes(1);
    game.move('e2', 'e4');
    expect(game.controller.getTurn()).toBe('b');
  });

  it('destroy while art is loading removes the deferred readiness callback', () => {
    host.presentationReady = false;
    const game = mount(); const ready = vi.fn(); game.manager.onReady(ready);
    game.manager.destroy();
    host.presentationReady = true; host.attackEvents.emit('create');
    expect(ready).not.toHaveBeenCalled();
    expect(host.attackEvents.listenerCount('create')).toBe(0);
    expect(game.controller.getTurn()).toBe('w');
  });

  it('identifies a moved Flamehuffer rook victim with authoritative class and colour', () => {
    const game = mount();
    for (const [from, to] of [['a2','a4'], ['a7','a5'], ['a1','a3'], ['a8','a6'], ['a3','b3'], ['a6','b6']]) game.move(from, to);
    const before = game.controller.getFen();
    game.move('b3', 'b6');
    expect(director.getCurrentContext()).toMatchObject({
      attackerCharacterId: 'fireworm', defenderCharacterId: 'flamehuffer',
      defenderPieceType: 'r', defenderColor: 'b',
    });
    expect(game.controller.getCharacterId('h8')).toBe('common_or_garden');
    expect(game.controller.getFen()).toBe(before);
    director.skip();
    expect(game.controller.getCharacterId('b6')).toBe('fireworm');
    game.controller.undo();
    expect(game.controller.getFen()).toBe(before);
    expect(game.controller.getCharacterId('b3')).toBe('fireworm');
    expect(game.controller.getCharacterId('b6')).toBe('flamehuffer');
  });

  it('preserves a moved Hookfang defender and restores both identities after Undo', () => {
    const game = mount(new ChessGameController('4k3/8/7r/8/8/8/8/R3K2R w KQ - 0 1'));
    game.move('h1', 'h3');
    game.move('h6', 'h3');
    expect(director.getCurrentContext()?.defenderCharacterId).toBe('hookfang');
    const before = game.controller.getFen();
    const attacker = game.controller.getCharacterId('h6');
    director.skip();
    expect(game.controller.getCharacterId('h3')).toBe(attacker);
    game.controller.undo();
    expect(game.controller.getFen()).toBe(before);
    expect(game.controller.getCharacterId('h3')).toBe('hookfang');
    expect(game.controller.getCharacterId('h6')).toBe(attacker);
  });

  it.each([
    ['fireworm', 'a1', 'a3', 'h7', 'h6', 'a6'],
    ['hookfang', 'h1', 'h3', 'a6', 'a5', 'h7'],
  ])('routes the moved %s rook by its identity and commits only once', (id, from, via, replyFrom, replyTo, to) => {
    const game = mount(new ChessGameController('4k3/7p/p7/8/8/8/8/R3K2R w KQ - 0 1'));
    game.move(from, via);
    game.move(replyFrom, replyTo);
    const before = game.controller.getFen();
    game.move(via, to);
    expect(director.getCurrentContext()?.attackerCharacterId).toBe(id);
    expect(game.controller.getFen()).toBe(before);
    const stale = complete;
    director.skip();
    stale();
    expect(game.controller.getPieceAt(to)).toEqual({ type: 'r', color: 'w' });
    expect(game.controller.getCharacterId(to)).toBe(id);
    expect(game.controller.getTurn()).toBe('b');
    game.controller.undo();
    expect(game.controller.getFen()).toBe(before);
    expect(game.controller.getCharacterId(via)).toBe(id);
  });

  it('leaving cancels the pending move, releases locks and allows a new game', () => {
    const old = capture();
    const fen = old.controller.getFen();
    const staleComplete = complete;
    old.manager.destroy();
    expect(old.controller.getFen()).toBe(fen);
    expect(old.controller.isInputLocked()).toBe(false);
    expect(old.input.isLocked()).toBe(false);
    expect(director.getState()).toBe('idle');
    const next = capture();
    old.manager.destroy();
    staleComplete();
    old.move('g1', 'f3');
    expect(next.controller.isInputLocked()).toBe(true);
    expect(director.getState()).toBe('preparing');
    expect(old.controller.getFen()).toBe(fen);
    complete();
    expect(next.controller.getPieceAt('d5')?.color).toBe('w');
  });

  it.each(['natural', 'skip'])('%s completion commits once through the manager', (mode) => {
    const game = capture();
    const commit = vi.spyOn(game.controller, 'commitMove');
    if (mode === 'skip') director.skip();
    else complete();
    complete();
    director.skip();
    expect(commit).toHaveBeenCalledTimes(1);
    expect(game.controller.isInputLocked()).toBe(false);
    expect(game.input.isLocked()).toBe(false);
    expect(game.controller.getPieceAt('d5')?.color).toBe('w');
  });

  it('scene presenter removal cancels the move and unlocks input', () => {
    const game = capture();
    const fen = game.controller.getFen();
    director.unregisterPresenter(presenter);
    complete();
    expect(game.controller.getFen()).toBe(fen);
    expect(game.controller.isInputLocked()).toBe(false);
    expect(game.input.isLocked()).toBe(false);
  });

  it('clears promotion callbacks and subscriptions on repeated destroy', () => {
    const controller = new ChessGameController('8/P7/8/8/8/8/8/4K2k w - - 0 1');
    const game = mount(controller);
    const promote = vi.fn();
    game.manager.onPromotionRequired(promote);
    game.move('a7', 'a8');
    expect(promote).toHaveBeenCalledTimes(1);
    const fen = controller.getFen();
    game.manager.destroy();
    game.manager.destroy();
    game.manager.completePromotion('q');
    game.move('a7', 'a8');
    expect(controller.getFen()).toBe(fen);
    expect(promote).toHaveBeenCalledTimes(1);
    expect(host.destroy).toHaveBeenCalledTimes(1);
    game.board.updateBoardState.mockClear();
    controller.reset();
    expect(game.board.updateBoardState).not.toHaveBeenCalled();
  });

  it('refreshes moved canvas bounds before Phaser input and removes native listeners on destroy', () => {
    const game = mount(undefined, false);
    const order: string[] = [];
    // Phaser installs its bubble listener during boot, before manager readiness.
    game.canvas.addEventListener('mousedown', () => order.push('phaser'));
    game.canvas.addEventListener('touchstart', () => order.push('phaser'));
    host.updateBounds.mockImplementation(() => order.push('bounds'));
    game.events.emit('ready');
    game.canvas.dispatchEvent(new MouseEvent('mousedown'));
    game.canvas.dispatchEvent(new Event('touchstart'));
    expect(order).toEqual(['bounds', 'phaser', 'bounds', 'phaser']);
    game.manager.destroy();
    order.length = 0;
    game.canvas.dispatchEvent(new MouseEvent('mousedown'));
    game.canvas.dispatchEvent(new Event('touchstart'));
    expect(order).toEqual(['phaser', 'phaser']);
  });

  it('ignores delayed ready events and init after destruction', () => {
    const game = mount(undefined, false);
    const ready = vi.fn();
    game.manager.onReady(ready);
    const delayedReady = game.events.listeners('ready')[0];
    game.manager.destroy();
    delayedReady();
    game.events.emit('ready');
    game.manager.init('test');
    game.manager.onReady(ready);
    expect(ready).not.toHaveBeenCalled();
    expect(game.events.listenerCount('ready')).toBe(0);
  });

  it('tracks settled parent size and ignores resize callbacks after destruction', () => {
    let notify!: ResizeObserverCallback;
    const disconnect = vi.fn();
    const observe = vi.fn();
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: ResizeObserverCallback) { notify = callback; }
      observe = observe;
      disconnect = disconnect;
    });
    try {
      const { manager, events, canvas } = mount(new ChessGameController(), false);
      const parent = document.createElement('div');
      parent.append(canvas);
      vi.spyOn(parent, 'getBoundingClientRect').mockReturnValue({ width: 800, height: 300 } as DOMRect);
      events.emit('ready');
      expect(observe).toHaveBeenCalledWith(parent);
      host.setParentSize.mockClear();
      notify([], {} as ResizeObserver);
      expect(host.setParentSize).toHaveBeenCalledWith(800, 300);
      manager.destroy();
      expect(disconnect).toHaveBeenCalledOnce();
      host.setParentSize.mockClear();
      notify([], {} as ResizeObserver);
      expect(host.setParentSize).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

});
