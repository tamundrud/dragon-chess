import type { ChessPiece, PieceColor, PieceType } from '../../chess/chessTypes';

export const portraitIds: Record<PieceColor, Record<PieceType, readonly string[]>> = {
  w: {
    k: ['stoick'],
    q: ['valhallarama'],
    r: ['fireworm', 'hookfang'],
    b: ['hiccup', 'toothless'],
    n: ['windwalker', 'one_eye'],
    p: ['viking_warrior'],
  },
  b: {
    k: ['mogadon'],
    q: ['hairy_scary_librarian'],
    r: ['flamehuffer', 'common_or_garden'],
    b: ['thuggory', 'killer'],
    n: ['driller_dragon', 'poisonous_piffleworm'],
    p: ['rival_generic'],
  },
};

export const boardSources = ['/art/board-pieces/pieces.webp', '/art/board-pieces/pieces.json'] as const;
export const BOARD_PIECE_ATLAS = 'board-pieces';
export const BOARD_PIECE_SYMBOLS: Record<PieceType, string> = {
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟︎',
};

export function boardPortrait(color: PieceColor, type: PieceType, id?: string): string {
  const options = portraitIds[color][type];
  return id && options.includes(id) ? id : options[0];
}

export function boardCharacterIds(
  board: (ChessPiece | null)[][],
  readId: (square: string) => string | undefined,
): ReadonlyMap<string, string> {
  const ids = new Map<string, string>();
  board.forEach((rank, row) => rank.forEach((piece, col) => {
    if (!piece) return;
    const square = `${String.fromCharCode(97 + col)}${8 - row}`;
    const id = readId(square);
    if (id) ids.set(square, id);
  }));
  return ids;
}
