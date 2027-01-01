import Phaser from 'phaser';
import { ChessPiece, GameStatus } from '../../chess/chessTypes';
import { boardSources, BOARD_PIECE_ATLAS, BOARD_PIECE_SYMBOLS, boardPortrait } from '../characters/boardPieceArt';
import { InputController } from '../input/InputController';

export class BoardScene extends Phaser.Scene {
  private boardGraphics!: Phaser.GameObjects.Graphics;
  private coordinates!: Phaser.GameObjects.Container;
  private highlightGraphics!: Phaser.GameObjects.Graphics;
  private pieceContainers: Map<string, Phaser.GameObjects.Container> = new Map();
  private squareSize: number = 64;
  private boardOffsetX: number = 0;
  private boardOffsetY: number = 0;
  private currentBoard: (ChessPiece | null)[][] = [];
  private characterIds: ReadonlyMap<string, string> = new Map();
  private selectedSquare: string | null = null;
  private legalTargets: string[] = [];
  private lastMove: { from: string; to: string } | null = null;
  private gameStatus?: GameStatus;
  private inputController!: InputController;
  private cleanedUp = true;

  constructor() {
    super({ key: 'BoardScene' });
  }

  create(): void {
    this.cleanedUp = false;
    this.boardGraphics = this.add.graphics();
    this.coordinates = this.add.container();
    this.highlightGraphics = this.add.graphics();
    this.inputController = new InputController();

    this.calculateBoardDimensions();
    this.drawBoard();
    this.setupInputHandling();

    this.scale.on('resize', this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleSceneCleanup, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.handleSceneCleanup, this);

    if (!this.textures.exists(BOARD_PIECE_ATLAS)) {
      this.load.once(`filecomplete-atlas-${BOARD_PIECE_ATLAS}`, this.renderPieces, this);
      this.load.atlas(BOARD_PIECE_ATLAS, ...boardSources);
      this.load.start();
    }
  }

  public lastMoveCenter() {
    return this.lastMove && this.getSquareCenter(this.lastMove.to);
  }

  public getSquareCenter(square: string): { x: number; y: number } {
    return {
      x: this.boardOffsetX + (square.charCodeAt(0) - 97 + 0.5) * this.squareSize,
      y: this.boardOffsetY + (8 - Number(square[1]) + 0.5) * this.squareSize,
    };
  }

  private calculateBoardDimensions(): void {
    const width = this.scale.width;
    const height = this.scale.height;
    const maxBoardSize = Math.min(width * 0.94, height * 0.94, 640);
    this.squareSize = Math.floor(maxBoardSize / 8);
    this.boardOffsetX = Math.floor((width - this.squareSize * 8) / 2);
    this.boardOffsetY = Math.floor((height - this.squareSize * 8) / 2);
  }

  private drawBoard(): void {
    this.boardGraphics.clear();
    this.coordinates.removeAll(true);
    if (this.squareSize === 0) return;

    const x = this.boardOffsetX;
    const y = this.boardOffsetY;
    const size = this.squareSize * 8;
    this.boardGraphics.fillStyle(0x1a1517);
    this.boardGraphics.fillRoundedRect(x - 10, y - 10, size + 20, size + 20, 6);
    this.boardGraphics.lineStyle(1, 0xc19a65);
    this.boardGraphics.strokeRoundedRect(x - 10, y - 10, size + 20, size + 20, 6);
    this.boardGraphics.fillStyle(0x533d33);
    this.boardGraphics.fillRoundedRect(x - 7, y - 7, size + 14, size + 14, 3);

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        this.boardGraphics.fillStyle((row + col) % 2 === 0 ? 0xdfc8a2 : 0x997e68);
        this.boardGraphics.fillRect(x + col * this.squareSize, y + row * this.squareSize, this.squareSize, this.squareSize);
      }
    }

    const textStyle = { fontFamily: 'Arial, sans-serif', fontSize: '8px', color: '#f4d3a1' };
    for (let i = 0; i < 8; i++) {
      const offset = (i + 0.5) * this.squareSize;
      this.coordinates.add(this.add.text(x - 5, y + offset, String(8 - i), textStyle).setOrigin(0.5));
      this.coordinates.add(this.add.text(x + offset, y + size + 5, String.fromCharCode(97 + i), textStyle).setOrigin(0.5));
    }
  }

  private setupInputHandling(): void {
    this.input.on('pointerdown', this.handlePointerDown, this);
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.inputController.isLocked() || this.squareSize === 0) return;

    const col = Math.floor((pointer.x - this.boardOffsetX) / this.squareSize);
    const row = Math.floor((pointer.y - this.boardOffsetY) / this.squareSize);

    if (col >= 0 && col < 8 && row >= 0 && row < 8) {
      const file = String.fromCharCode(97 + col);
      const rank = (8 - row).toString();
      const square = `${file}${rank}`;
      this.inputController.handleSquareSelect(square);
    }
  }

  private handleSceneCleanup(): void {
    if (this.cleanedUp) return;
    this.cleanedUp = true;
    this.events.off(Phaser.Scenes.Events.SHUTDOWN, this.handleSceneCleanup, this);
    this.events.off(Phaser.Scenes.Events.DESTROY, this.handleSceneCleanup, this);
    this.scale.off('resize', this.handleResize, this);
    this.input.off('pointerdown', this.handlePointerDown, this);
    this.load.off(`filecomplete-atlas-${BOARD_PIECE_ATLAS}`, this.renderPieces, this);
    this.inputController?.setLocked(false);
    this.pieceContainers.forEach((container) => container.destroy());
    this.pieceContainers.clear();
  }

  public getInputController(): InputController {
    return this.inputController;
  }

  public updateBoardState(
    board: (ChessPiece | null)[][],
    legalTargetSquares: string[] = [],
    lastMove: { from: string; to: string } | null = null,
    status?: GameStatus,
    characterIds: ReadonlyMap<string, string> = new Map(),
  ): void {
    this.currentBoard = board;
    this.characterIds = characterIds;
    this.legalTargets = legalTargetSquares;
    this.lastMove = lastMove;
    this.gameStatus = status;
    this.renderPieces();
    this.renderHighlights();
  }

  public updateSelection(square: string | null, legalTargetSquares: string[] = []): void {
    this.selectedSquare = square;
    this.legalTargets = legalTargetSquares;
    this.renderHighlights();
  }

  private renderHighlights(): void {
    if (!this.highlightGraphics) return;
    this.highlightGraphics.clear();
    if (this.squareSize === 0) return;

    // Render last move highlight
    if (this.lastMove) {
      [this.lastMove.from, this.lastMove.to].forEach((sq) => {
        const { col, row } = this.squareToCoords(sq);
        const x = this.boardOffsetX + col * this.squareSize;
        const y = this.boardOffsetY + row * this.squareSize;
        this.highlightGraphics.fillStyle(0x6f542f, 0.26);
        this.highlightGraphics.fillRect(x, y, this.squareSize, this.squareSize);
      });
    }

    // Render check highlight
    if (this.gameStatus?.inCheck) {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = this.currentBoard[r]?.[c];
          if (piece && piece.type === 'k' && piece.color === this.gameStatus.turn) {
            const x = this.boardOffsetX + c * this.squareSize;
            const y = this.boardOffsetY + r * this.squareSize;
            // Glowing red ruby highlight
            this.highlightGraphics.fillStyle(0xef4444, 0.35);
            this.highlightGraphics.fillRect(x, y, this.squareSize, this.squareSize);
            this.highlightGraphics.lineStyle(3, 0xef4444, 1);
            this.highlightGraphics.strokeRect(x + 1, y + 1, this.squareSize - 2, this.squareSize - 2);
          }
        }
      }
    }

    // Render selected square highlight
    if (this.selectedSquare) {
      const { col, row } = this.squareToCoords(this.selectedSquare);
      const x = this.boardOffsetX + col * this.squareSize;
      const y = this.boardOffsetY + row * this.squareSize;
      this.highlightGraphics.lineStyle(3, 0x264f43, 1);
      this.highlightGraphics.strokeRect(x + 1, y + 1, this.squareSize - 2, this.squareSize - 2);
      this.highlightGraphics.fillStyle(0x579481, 0.39);
      this.highlightGraphics.fillRect(x, y, this.squareSize, this.squareSize);
    }

    // Render legal targets (temporary circles/dots vs capture indicators)
    this.legalTargets.forEach((square) => {
      const { col, row } = this.squareToCoords(square);
      const x = this.boardOffsetX + col * this.squareSize;
      const y = this.boardOffsetY + row * this.squareSize;
      const centerX = x + this.squareSize * 0.5;
      const centerY = y + this.squareSize * 0.5;

      const targetPiece = this.currentBoard[row]?.[col];
      let isCapture = targetPiece !== null && targetPiece !== undefined;

      // Check en passant
      if (!isCapture && this.selectedSquare) {
        const selCoords = this.squareToCoords(this.selectedSquare);
        const selPiece = this.currentBoard[selCoords.row]?.[selCoords.col];
        if (selPiece?.type === 'p' && col !== selCoords.col) {
          isCapture = true;
        }
      }

      if (isCapture) {
        // Draw distinct capture ring around opponent piece
        this.highlightGraphics.lineStyle(3, 0x264f43, 1);
        this.highlightGraphics.strokeRect(x + 1.5, y + 1.5, this.squareSize - 3, this.squareSize - 3);
        this.highlightGraphics.lineStyle(1, 0xf4f2c9, 1);
        this.highlightGraphics.strokeRect(x + 1.5, y + 1.5, this.squareSize - 3, this.squareSize - 3);
      } else {
        const radius = Math.max(4, this.squareSize * 0.11);
        this.highlightGraphics.fillStyle(0x30564e);
        this.highlightGraphics.fillCircle(centerX, centerY, radius);
        this.highlightGraphics.lineStyle(1, 0xe8e9be);
        this.highlightGraphics.strokeCircle(centerX, centerY, radius);
      }
    });
  }

  private renderPieces(): void {
    this.pieceContainers.forEach((container) => container.destroy());
    this.pieceContainers.clear();
    if (this.squareSize === 0) return;

    this.currentBoard.forEach((rank, row) => rank.forEach((piece, col) => {
      if (!piece) return;
      const square = `${String.fromCharCode(97 + col)}${8 - row}`;
      const center = this.getSquareCenter(square);
      const container = this.add.container(center.x, center.y);
      const frame = boardPortrait(piece.color, piece.type, this.characterIds.get(square));

      if (this.textures.exists(BOARD_PIECE_ATLAS) && this.textures.get(BOARD_PIECE_ATLAS).has(frame)) {
        container.add(this.add.image(0, 0, BOARD_PIECE_ATLAS, frame).setDisplaySize(this.squareSize, this.squareSize));
      } else {
        const white = piece.color === 'w';
        const edge = white ? 0xf9db91 : 0xd6f4ef;
        const radius = this.squareSize * 0.36;
        const marker = this.add.graphics();
        marker.fillStyle(white ? 0x5a2d22 : 0x142f43);
        marker.lineStyle(2, edge);
        if (white) {
          marker.fillCircle(0, 0, radius);
          marker.strokeCircle(0, 0, radius);
        } else {
          const shield = [
            { x: -radius, y: -radius }, { x: radius, y: -radius },
            { x: radius, y: radius * 0.4 }, { x: 0, y: radius },
            { x: -radius, y: radius * 0.4 },
          ];
          marker.fillPoints(shield, true);
          marker.strokePoints(shield, true);
        }
        const symbol = this.add.text(0, 0, BOARD_PIECE_SYMBOLS[piece.type], {
          fontFamily: 'DejaVu Sans, Georgia, serif',
          fontSize: `${Math.floor(this.squareSize * 0.54)}px`,
          color: white ? '#f9db91' : '#d6f4ef',
        }).setOrigin(0.5);
        container.add([marker, symbol]);
      }
      this.pieceContainers.set(square, container);
    }));
  }

  private squareToCoords(square: string): { col: number; row: number } {
    const col = square.charCodeAt(0) - 97;
    const row = 8 - parseInt(square.charAt(1), 10);
    return { col, row };
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.cameras.main.setViewport(0, 0, gameSize.width, gameSize.height);
    this.calculateBoardDimensions();
    this.drawBoard();
    this.renderPieces();
    this.renderHighlights();
  }
}
