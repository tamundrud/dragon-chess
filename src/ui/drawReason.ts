import type { GameStatus } from '../chess/chessTypes';

export function drawReason(status: GameStatus['status']) {
  switch (status) {
    case 'stalemate': return 'Stalemate';
    case 'threefold_repetition': return 'Draw by threefold repetition';
    case 'insufficient_material': return 'Draw by insufficient material';
    // ChessGameController has already excluded every other chess.js draw.
    case 'draw': return 'Draw by the fifty-move rule';
    default: return '';
  }
}
