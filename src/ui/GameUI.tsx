import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronsUp, Diamond, RotateCcw, Undo2 } from 'lucide-react';
import { ChessGameController } from '../chess/ChessGameController';
import { ChessMoveRequest, GameStatus, PieceColor } from '../chess/chessTypes';
import { drawReason } from './drawReason';
import { GameFinale } from './GameFinale';
import { PhaserGameManager } from '../game/PhaserGameManager';
import { AudioController } from '../game/audio/AudioController';
import { AttackDirector } from '../game/animation/AttackDirector';
import { CharacterRegistry } from '../game/characters/CharacterRegistry';
import { resolveFirewormDefender } from '../game/animation/firewormDefender';
import { AttackLifecycleState } from '../game/animation/attackTypes';

interface GameUIProps {
  controller: ChessGameController;
  settingsOpen: boolean;
  onBackToMenu: () => void;
  onOpenSettings: React.MouseEventHandler<HTMLButtonElement>;
}

export const GameUI: React.FC<GameUIProps> = ({ controller, settingsOpen, onBackToMenu, onOpenSettings }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const managerRef = useRef<PhaserGameManager | null>(null);
  const [status, setStatus] = useState<GameStatus>(controller.getStatus());
  const [attackLabel, setAttackLabel] = useState('');
  const [attackState, setAttackState] = useState<AttackLifecycleState>('idle');
  const isAttackActive = attackState !== 'idle' && attackState !== 'completing';
  const [promotionReq, setPromotionReq] = useState<{ request: ChessMoveRequest; turn: PieceColor } | null>(null);
  const [isGameReady, setIsGameReady] = useState(false);

  useEffect(() => {
    // Subscribe to chess controller status updates
    const unsubChess = controller.subscribe((newStatus) => {
      setStatus(newStatus);
    });

    // Subscribe to attack director to disable undo/restart during animations
    const unsubAttack = AttackDirector.getInstance().subscribe((state, context) => {
      setAttackState(state);
      setAttackLabel(context && state !== 'idle'
        ? `${CharacterRegistry.getInstance().getById(context.attackerCharacterId)?.displayName ?? 'Attacker'} captures ${resolveFirewormDefender(context).label.split('\n')[0].toLowerCase()}` : '');
    });

    return () => {
      unsubChess();
      unsubAttack();
    };
  }, [controller]);

  useEffect(() => {
    if (containerRef.current && !managerRef.current) {
      const manager = new PhaserGameManager(controller);
      const unsubscribeReady = manager.onReady(() => setIsGameReady(true));
      manager.init('phaser-container');
      managerRef.current = manager;

      manager.onPromotionRequired((request, turn) => {
        setPromotionReq({ request, turn });
      });

      return () => {
        unsubscribeReady();
        manager.destroy();
        managerRef.current = null;
      };
    }

    return () => {
      if (managerRef.current) {
        managerRef.current.destroy();
        managerRef.current = null;
      }
    };
  }, [controller]);

  const handleUndo = () => {
    if (!isGameReady || isAttackActive || controller.isInputLocked()) return;
    setPromotionReq(null);
    if (controller.undo()) {
      const audio = AudioController.getInstance();
      audio.stopEffects();
      audio.playSound('undo');
    }
  };

  const handleRestart = () => {
    if (!isGameReady || isAttackActive || controller.isInputLocked()) return;
    setPromotionReq(null);
    const audio = AudioController.getInstance();
    audio.stopEffects();
    controller.reset();
    audio.playSound('menu');
  };

  const leaveGame = () => {
    managerRef.current?.destroy();
    onBackToMenu();
  };
  const showFinale = isGameReady && attackState === 'idle' && status.isGameOver && (!status.winner || !settingsOpen);
  const factionName = (color: PieceColor) => color === 'w' ? 'Hairy Hooligans' : 'Meatheads';
  const resultText = status.status === 'checkmate' && status.winner
    ? `${factionName(status.winner)} win by checkmate`
    : status.status === 'stalemate' ? 'Stalemate' : status.isGameOver ? 'Draw' : '';
  const turnLabel = status.turn === 'w' ? 'White' : 'Black';
  const turnText = status.inCheck ? `${turnLabel} in check` : `${turnLabel} to move`;

  return (
    <div
      id="game-ui"
      data-game-ready={isGameReady ? 'true' : 'false'}
      data-attack-state={attackState}
      className="chess-game"
    >
      {!(status.winner && status.isGameOver) && (
        <div role="status" aria-live="polite" className="sr-only">
          {attackLabel || drawReason(status.status) || resultText || `${turnText}. ${factionName(status.turn)}.`}
        </div>
      )}
      <header className="chess-game-header">
        <button
          id="back-menu-btn"
          className="chess-control"
          aria-label="Back to menu"
          onClick={leaveGame}
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Menu
        </button>
        <h1>Dragon Chess</h1>
        <button id="game-settings-btn" className="chess-control" onClick={onOpenSettings}>
          Settings
        </button>
      </header>

      <main className="chess-game-board">
        <div className="chess-game-stage">
          <div id="phaser-container" ref={containerRef} />
          {showFinale && (
            <GameFinale status={status} factionName={factionName} onReplay={handleRestart}
              onMenu={leaveGame} origin={() => managerRef.current?.lastMoveCenter()} />
          )}
          {!isGameReady && <div role="status" className="chess-game-loading">Getting the board ready…</div>}
        </div>
        {(['b', 'w'] as const).map(color => {
          const isWhite = color === 'w';
          const active = (status.winner ?? status.turn) === color;
          const label = active && resultText
            ? status.status === 'checkmate' ? 'Wins by checkmate' : resultText
            : active ? turnText : isWhite ? 'White' : 'Black';
          return (
            <div key={color} className={`chess-faction chess-faction-${color}`} id={active ? 'game-status-banner' : undefined}>
              <span className="chess-faction-mark" aria-hidden="true">
                {isWhite ? <ChevronsUp size={16} /> : <Diamond size={13} />}
              </span>
              <div>
                <div className="chess-faction-turn">{label}</div>
                <div className="chess-faction-name">{factionName(color)}</div>
              </div>
            </div>
          );
        })}

      {/* Promotion Selection Modal Overlay */}
      {promotionReq && (
        <div id="promotion-modal-overlay" className="chess-promotion">
          <div className="chess-promotion-panel surface w-full max-w-sm rounded-sm border gold-border p-4 shadow-2xl bg-[#121212]">
            <h3 className="serif text-center text-lg font-bold uppercase tracking-widest gold-text mb-2">
              Promote Pawn
            </h3>
            <p className="text-center text-xs text-[#a0aec0] mb-6 uppercase tracking-wider">
              Choose your champion:
            </p>
            <div className="grid grid-cols-2 gap-3 mb-6">
              <button
                id="promote-q-btn"
                onClick={() => {
                  managerRef.current?.completePromotion('q');
                  setPromotionReq(null);
                }}
                className="flex flex-col items-center justify-center p-4 rounded-sm border border-[#333] hover:border-[#b8860b] bg-[#1a1a1a] hover:bg-[#222] transition-all active:scale-95"
              >
                <span className="text-2xl font-bold gold-text mb-1">Q</span>
                <span className="text-xs font-bold tracking-wider uppercase">Queen</span>
              </button>
              <button
                id="promote-r-btn"
                onClick={() => {
                  managerRef.current?.completePromotion('r');
                  setPromotionReq(null);
                }}
                className="flex flex-col items-center justify-center p-4 rounded-sm border border-[#333] hover:border-[#b8860b] bg-[#1a1a1a] hover:bg-[#222] transition-all active:scale-95"
              >
                <span className="text-2xl font-bold gold-text mb-1">R</span>
                <span className="text-xs font-bold tracking-wider uppercase">Rook</span>
              </button>
              <button
                id="promote-b-btn"
                onClick={() => {
                  managerRef.current?.completePromotion('b');
                  setPromotionReq(null);
                }}
                className="flex flex-col items-center justify-center p-4 rounded-sm border border-[#333] hover:border-[#b8860b] bg-[#1a1a1a] hover:bg-[#222] transition-all active:scale-95"
              >
                <span className="text-2xl font-bold gold-text mb-1">B</span>
                <span className="text-xs font-bold tracking-wider uppercase">Bishop</span>
              </button>
              <button
                id="promote-n-btn"
                onClick={() => {
                  managerRef.current?.completePromotion('n');
                  setPromotionReq(null);
                }}
                className="flex flex-col items-center justify-center p-4 rounded-sm border border-[#333] hover:border-[#b8860b] bg-[#1a1a1a] hover:bg-[#222] transition-all active:scale-95"
              >
                <span className="text-2xl font-bold gold-text mb-1">N</span>
                <span className="text-xs font-bold tracking-wider uppercase">Knight</span>
              </button>
            </div>
            <button
              id="promote-cancel-btn"
              onClick={() => {
                managerRef.current?.cancelPromotion();
                setPromotionReq(null);
              }}
              className="w-full py-2.5 text-xs font-bold uppercase tracking-widest text-[#a0aec0] hover:text-[#e0e0e0] border border-[#333] rounded-sm transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      </main>

      <footer className="chess-game-controls">
        <button
          id="undo-btn"
          onClick={handleUndo}
          disabled={!isGameReady || isAttackActive || status.isGameOver || controller.isInputLocked()}
          className="chess-control"
        >
          <Undo2 size={16} aria-hidden="true" />
          Undo
        </button>
        <button
          id="restart-btn"
          onClick={handleRestart}
          disabled={!isGameReady || isAttackActive}
          className="chess-control"
        >
          <RotateCcw size={16} aria-hidden="true" />
          Restart
        </button>
      </footer>
    </div>
  );
};
