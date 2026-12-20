// Each position is one move before adjudication. The rook capture at halfmove
// 100 would reset the clock and start an attack if terminal input leaked.
export const endings = [
  ['checkmate', 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', 'd8', 'h4', 'e2', 'e4'],
  ['stalemate', '4k3/4P3/3K4/8/8/8/8/8 w - - 0 1', 'd6', 'e6', 'e8', 'd8'],
  ['insufficient_material', '4k3/8/8/8/8/8/4r3/4K3 w - - 0 1', 'e1', 'e2', 'e8', 'd8'],
  ['draw', '4k3/8/8/8/8/8/r7/R2K4 w - - 99 55', 'd1', 'e1', 'a2', 'a1'],
] as const;
