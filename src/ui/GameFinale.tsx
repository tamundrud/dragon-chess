import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Crown, Scale } from 'lucide-react';
import type { GameStatus, PieceColor } from '../chess/chessTypes';
import { AudioController } from '../game/audio/AudioController';
import { useSettings } from '../settings/useSettings';
import { finaleArt, finaleDurationMs } from './finaleArt';
import { animateFinale } from './animateFinale';
import { drawReason } from './drawReason';
import './GameFinale.css';

interface FinaleProps {
  status: GameStatus;
  factionName: (color: PieceColor) => string;
  onMenu: () => void;
  onReplay: () => void;
  origin: () => { x: number; y: number } | undefined;
}

export function GameFinale(props: FinaleProps) {
  const { status } = props;
  if (status.status === 'checkmate' && status.winner) {
    return <Victory {...props} winner={status.winner} />;
  }
  return <Draw status={status.status} />;
}

function Draw({ status }: { status: GameStatus['status'] }) {
  const [settings] = useSettings();
  const [speed] = useState(settings.animationMode);
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setFinished(true), speed === 'fast' ? 2000 : 3600);
    return () => window.clearTimeout(timer);
  }, [speed]);
  if (finished) return null;
  return (
    <div className="game-finale" data-side="draw" aria-hidden="true">
      <div className="finale-banner">
        <Scale size={32} />
        <div className="finale-caption">Game over</div>
        <strong>{drawReason(status)}</strong>
      </div>
    </div>
  );
}

function Victory({ winner, factionName, onReplay, onMenu, origin }: FinaleProps & { winner: PieceColor }) {
  const [settings] = useSettings();
  const [fast] = useState(settings.animationMode === 'fast');
  const [motion] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)'));
  const instant = settings.reducedMotion || !settings.animationEnabled || settings.animationMode === 'instant';
  const [ready, setReady] = useState(false);
  const [done, setDone] = useState(instant || !!motion?.matches);
  if (!done && instant) setDone(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const effects = useRef<HTMLCanvasElement>(null);
  const getOrigin = useRef(origin);
  const name = factionName(winner);
  const skip = () => {
    if (!ready) AudioController.getInstance().stopFinale();
    setDone(true);
  };

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  useLayoutEffect(() => { action.current?.focus(); }, [done]);

  useEffect(() => {
    if (done) return;
    const finish = () => setDone(true);
    motion?.addEventListener('change', finish);
    if (!ready) {
      // Leave the final board and Skip available while the winning sheet loads.
      const fallback = window.setTimeout(finish, 2500);
      return () => {
        window.clearTimeout(fallback);
        motion?.removeEventListener('change', finish);
      };
    }
    const audio = AudioController.getInstance();
    audio.playFinale(winner, fast);
    const rate = fast ? 2 : 1;
    const timer = window.setTimeout(finish, finaleDurationMs / rate);
    const cancel = animateFinale(stage.current!, effects.current!, winner, rate, getOrigin.current);
    return () => {
      window.clearTimeout(timer);
      motion?.removeEventListener('change', finish);
      cancel();
      audio.stopFinale();
    };
  }, [winner, done, fast, motion, ready]);

  return (
    <dialog ref={dialog} className="game-finale" data-side={winner} data-done={done} data-ready={ready}
      aria-labelledby="victory-announcement"
      onKeyDown={event => {
        if (event.repeat && (event.key === 'Enter' || event.key === ' ' || event.key === 'Escape')) event.preventDefault();
      }}
      onCancel={event => { event.preventDefault(); if (!done) skip(); }}>
      <div id="victory-announcement" className="sr-only" role="status" aria-live="off">{name} win by checkmate</div>
      <div ref={stage} className="victory-stage" aria-hidden="true">
        <div className="victory-sky" style={{ backgroundImage: winner === "w" ? "url(/art/fireworm/cove.webp)" : "url(/art/environment/harbor.webp)" }} />
        <div className="victory-painting">
          <img src={finaleArt[winner]} alt="" onLoad={event => {
            const image = event.currentTarget;
            if (!image.decode) setReady(true);
            else image.decode().then(() => setReady(true), () => setDone(true));
          }} onError={() => setDone(true)} />
        </div>
      </div>
      {done ? (
        <div className="victory-result">
          <div className="victory-title">
            <Crown aria-hidden="true" />
            <h2>{name} win!</h2>
            <p>Checkmate</p>
          </div>
          <div className="victory-actions">
            <button ref={action} onClick={onReplay}>Play Again</button>
            <button onClick={onMenu}>Main Menu</button>
          </div>
        </div>
      ) : (
        <>
          <canvas ref={effects} aria-hidden="true" />
          <button className="victory-skip" ref={action} onClick={skip}>Skip</button>
        </>
      )}
    </dialog>
  );
}
