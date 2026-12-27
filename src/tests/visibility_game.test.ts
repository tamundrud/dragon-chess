import { EventEmitter } from 'node:events';
import { afterEach, expect, it, vi } from 'vitest';
import { VisibilityGame } from '../game/VisibilityGame';

// As in Phaser, keep the emitter alive between destroy() and the next frame.
vi.mock('phaser', () => ({ default: {
  Core: { Events: { HIDDEN: 'hidden', VISIBLE: 'visible', FOCUS: 'focus', BLUR: 'blur' } },
  Game: class {
    config = { postBoot: vi.fn(), autoFocus: true };
    renderer = {};
    loop = { start: vi.fn() };
    events = new EventEmitter();
    step() {}
    onHidden = vi.fn();
    onVisible = vi.fn();
    onBlur = vi.fn();
    onFocus = vi.fn();
    destroy() {}
  },
} }));

class TestGame extends VisibilityGame {
  bootGame() { this.start(); }
  handlers() { return [this.onHidden, this.onVisible, this.onBlur, this.onFocus]; }
}

const games: TestGame[] = [];
function create() {
  const game = new TestGame({});
  games.push(game);
  return game;
}

afterEach(() => {
  for (const game of games.splice(0)) game.destroy(true);
  vi.restoreAllMocks();
});

function transition() {
  const hidden = vi.spyOn(document, 'hidden', 'get');
  window.dispatchEvent(new Event('blur'));
  hidden.mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event('visibilitychange'));
  window.dispatchEvent(new Event('focus'));
  hidden.mockRestore();
}

it('delivers each transition once and retires only the destroyed owner', () => {
  vi.spyOn(window, 'focus').mockImplementation(() => {});
  const old = create();
  old.bootGame();
  const emit = vi.spyOn(old.events, 'emit');
  transition();
  expect(emit.mock.calls.map(([event]) => event)).toEqual(['blur', 'hidden', 'visible', 'focus']);
  for (const handler of old.handlers()) expect(handler).toHaveBeenCalledTimes(1);

  const current = create();
  current.bootGame();
  old.destroy(true);
  emit.mockClear();
  transition();
  expect(emit).not.toHaveBeenCalled();
  for (const handler of current.handlers()) expect(handler).toHaveBeenCalledTimes(1);
});

it('starts the destruction frame without attaching late listeners or stealing focus', () => {
  const focus = vi.spyOn(window, 'focus').mockImplementation(() => {});
  const game = create();
  game.destroy(true);
  game.bootGame();
  expect(game.config.postBoot).toHaveBeenCalledWith(game);
  expect(game.loop.start).toHaveBeenCalledOnce();
  expect(focus).not.toHaveBeenCalled();
  const emit = vi.spyOn(game.events, 'emit');
  transition();
  expect(emit).not.toHaveBeenCalled();
});
