import { Preparation } from '../offline/Preparation';
import type { MouseEventHandler } from 'react';

interface StartMenuProps {
  onStartGame: () => void;
  onOpenSettings: MouseEventHandler<HTMLButtonElement>;
}

export function StartMenu({ onStartGame, onOpenSettings }: StartMenuProps) {
  return (
    <main id="start-menu" className="storybook-menu">
      <div className="storybook-titleplate">
        <h1>Dragon <span>Chess</span></h1>
        <p>Two players on this device</p>
        <button id="new-game-btn" type="button" className="storybook-button storybook-primary" onClick={onStartGame}>
          New Game
        </button>
        <button id="open-settings-btn" type="button" className="storybook-button" onClick={onOpenSettings}>
          Settings
        </button>
        {import.meta.env.PROD && <Preparation />}
        {import.meta.env.DEV && <a href="/?preview=fireworm">Watch Fireworm’s capture</a>}
      </div>
    </main>
  );
}
