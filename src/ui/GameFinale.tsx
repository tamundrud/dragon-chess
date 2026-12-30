import { useEffect, useState } from 'react';
import { Crown, Scale } from 'lucide-react';
import type { GameStatus, PieceColor } from '../chess/chessTypes';
import { useSettings } from '../settings/useSettings';
import './GameFinale.css';

interface FinaleProps {
  status: GameStatus;
  factionName: (color: PieceColor) => string;
}

// Mounted only after the final move commits and any capture has left the stage.
// GameUI keeps the persistent faction label and the single live announcement.
export function GameFinale({ status, factionName }: FinaleProps) {
  const [settings] = useSettings();
  const [finished, setFinished] = useState(false);
  const winner = status.status === 'checkmate' ? status.winner : undefined;
  // One deadline per result. Motion may stop, but never restart mid-celebration.
  const [speed] = useState(settings.animationMode);
  const staticOnly = !settings.animationEnabled || settings.reducedMotion || settings.animationMode === 'instant';
  const [stopped, setStopped] = useState(staticOnly);
  if (staticOnly && !stopped) setStopped(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setFinished(true), speed === 'fast' ? 2000 : 3600);
    return () => window.clearTimeout(timer);
  }, [speed]);

  if (finished) return null;

  return (
    <div className="game-finale" data-side={winner ?? 'draw'} data-speed={stopped || staticOnly ? 'instant' : speed} aria-hidden="true">
      <div className="finale-banner">
        {winner ? (
          <div className="finale-crest">
            {Array.from({ length: 11 }, (_, i) => (
              <span key={i} style={{ transform: `rotate(${i * 18 - 90}deg)` }}><i /></span>
            ))}
            <Crown size={40} strokeWidth={1.6} />
          </div>
        ) : <Scale size={32} />}
        <div className="finale-caption">{winner ? 'Checkmate' : 'Game over'}</div>
        <strong>{winner ? `${factionName(winner)} win!`
          : status.status === 'stalemate' ? 'Stalemate' : 'Draw'}</strong>
      </div>
    </div>
  );
}
