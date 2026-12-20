import { endings } from './terminalPositions';
import { describe, expect, it, vi } from 'vitest';
import { ChessGameController } from '../chess/ChessGameController';

function snapshot(game: ChessGameController) {
  return {
    status: game.getStatus(),
    board: game.getBoard(),
    last: game.getLastMove(),
    identities: [...'abcdefgh'].flatMap(file =>
      [...'12345678'].map(rank => game.getCharacterId(file + rank))),
  };
}

function expectFrozen(game: ChessGameController, from: string, to: string) {
  const before = snapshot(game);
  const listener = vi.fn();
  game.subscribe(listener);
  listener.mockClear();
  const request = { from, to };
  expect(game.commitMove(request)).toBeNull();
  expect(game.getLegalMoves()).toEqual([]);
  expect(game.getLegalMoves(from)).toEqual([]);
  expect(game.validateMove(request)).toBeNull();
  expect(game.prepareMove(request)).toBeNull();
  expect(snapshot(game)).toEqual(before);
  expect(listener).not.toHaveBeenCalled();
}

describe('terminal positions', () => {
  it('stops e4 only after the second knight cycle and preserves all eight plies', () => {
    const game = new ChessGameController();
    const history = [];
    for (let cycle = 1; cycle <= 2; cycle++) {
      for (const [from, to] of [['g1','f3'], ['g8','f6'], ['f3','g1'], ['f6','g8']]) {
        history.push(snapshot(game));
        expect(game.commitMove({ from, to })).not.toBeNull();
      }
      if (cycle === 1) {
        expect(game.getStatus().isGameOver).toBe(false);
        expect(game.prepareMove({ from: 'e2', to: 'e4' })).not.toBeNull();
      }
    }
    expect(game.getStatus()).toMatchObject({ status: 'threefold_repetition', isGameOver: true });
    expectFrozen(game, 'e2', 'e4');
    // The UI disables terminal Undo. The controller still supports history traversal.
    for (const prior of history.reverse()) {
      expect(game.undo()).toBe(true);
      expect(snapshot(game)).toEqual(prior);
    }
    expect(game.undo()).toBe(false);
  });

  it.each(endings)('freezes %s until reset', (status, fen, from, to, nextFrom, nextTo) => {
    const game = new ChessGameController(fen);
    expect(game.getStatus().isGameOver).toBe(false);
    expect(game.commitMove({ from, to })).not.toBeNull();
    expect(game.getStatus()).toMatchObject({ status, isGameOver: true });
    expectFrozen(game, nextFrom, nextTo);
    game.reset();
    expect(snapshot(game)).toEqual(snapshot(new ChessGameController()));
    expect(game.commitMove({ from: 'e2', to: 'e4' })?.san).toBe('e4');
  });
});
