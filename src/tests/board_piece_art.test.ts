import { describe, expect, it } from 'vitest';
import { ChessGameController } from '../chess/ChessGameController';
import type { PieceType } from '../chess/chessTypes';
import { boardPortrait } from '../game/characters/boardPieceArt';

function portraitAt(game: ChessGameController, square: string): string | undefined {
  const piece = game.getPieceAt(square);
  return piece ? boardPortrait(piece.color, piece.type, game.getCharacterId(square)) : undefined;
}

describe('board portraits', () => {
  it('maps all opening squares to the approved designs', () => {
    const game = new ChessGameController();
    const row = (rank: number) => [...'abcdefgh'].map(file => portraitAt(game, file + rank));
    expect(row(1)).toEqual(['fireworm', 'windwalker', 'hiccup', 'valhallarama', 'stoick', 'toothless', 'one_eye', 'hookfang']);
    expect(row(8)).toEqual(['flamehuffer', 'driller_dragon', 'thuggory', 'hairy_scary_librarian', 'mogadon', 'killer', 'poisonous_piffleworm', 'common_or_garden']);
    expect(row(2)).toEqual(Array(8).fill('viking_warrior'));
    expect(row(7)).toEqual(Array(8).fill('rival_generic'));
  });

  it('moves the starting portraits with their pieces and restores them on Undo', () => {
    const game = new ChessGameController();
    game.commitMove({ from: 'g1', to: 'f3' });
    game.commitMove({ from: 'g8', to: 'f6' });
    expect(portraitAt(game, 'f3')).toBe('one_eye');
    expect(portraitAt(game, 'f6')).toBe('poisonous_piffleworm');
    game.undo();
    expect(portraitAt(game, 'g8')).toBe('poisonous_piffleworm');
    expect(portraitAt(game, 'f6')).toBeUndefined();
  });

  const choices = [
    ['q', 'valhallarama', 'hairy_scary_librarian'],
    ['r', 'fireworm', 'flamehuffer'],
    ['b', 'hiccup', 'thuggory'],
    ['n', 'windwalker', 'driller_dragon'],
  ] as const satisfies readonly (readonly [PieceType, string, string])[];

  it.each(choices)('shows same-faction art for a promoted %s', (promotion, white, black) => {
    const whiteGame = new ChessGameController('7k/P7/8/8/8/8/8/7K w - - 0 1');
    const blackGame = new ChessGameController('7k/8/8/8/8/8/p7/7K b - - 0 1');
    whiteGame.commitMove({ from: 'a7', to: 'a8', promotion });
    blackGame.commitMove({ from: 'a2', to: 'a1', promotion });
    expect(portraitAt(whiteGame, 'a8')).toBe(white);
    expect(portraitAt(blackGame, 'a1')).toBe(black);
    if (promotion === 'r') expect(blackGame.getCharacterId('a1')).toBe('rival_generic');
  });

  it('uses the chess role and faction when a portrait id is absent or incompatible', () => {
    expect(boardPortrait('w', 'n')).toBe('windwalker');
    expect(boardPortrait('b', 'n', 'windwalker')).toBe('driller_dragon');
    expect(boardPortrait('b', 'r', 'rival_generic')).toBe('flamehuffer');
  });
});
