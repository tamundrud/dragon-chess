import React, { useEffect, useState } from 'react';
import { ChessGameController } from '../chess/ChessGameController';
import { StartMenu } from '../ui/StartMenu';
import { SettingsModal } from '../ui/SettingsModal';
import { GameUI } from '../ui/GameUI';
import { AudioController } from './audio/AudioController';

export const GameShell: React.FC = () => {
  const [screen, setScreen] = useState<'menu' | 'game'>('menu');
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [controller] = useState(() => new ChessGameController());

  useEffect(() => AudioController.getInstance().start(), []);
  useEffect(() => AudioController.getInstance().setScreen(screen), [screen]);

  const handleStartGame = () => {
    AudioController.getInstance().playSound('menu');
    controller.reset();
    setScreen('game');
  };

  const handleBackToMenu = () => {
    const audio = AudioController.getInstance();
    audio.stopEffects();
    audio.playSound('menu');
    setScreen('menu');
  };

  const handleOpenSettings: React.MouseEventHandler<HTMLButtonElement> = event => {
    event.currentTarget.focus();
    AudioController.getInstance().playSound('menu');
    setIsSettingsOpen(true);
  };

  return (
    <div id="game-shell" className="min-h-screen w-full bg-[#080808] font-sans selection:bg-[#b8860b] selection:text-[#080808]">
      {screen === 'menu' ? (
        <StartMenu
          onStartGame={handleStartGame}
          onOpenSettings={handleOpenSettings}
        />
      ) : (
        <GameUI
          controller={controller}
          settingsOpen={isSettingsOpen}
          onBackToMenu={handleBackToMenu}
          onOpenSettings={handleOpenSettings}
        />
      )}

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
};
