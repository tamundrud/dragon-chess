import { act, cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SettingsStore } from '../settings/SettingsStore';
import type { GameStatus, PieceColor } from '../chess/chessTypes';
import { GameFinale } from './GameFinale';

const mate: GameStatus = {
  status: 'checkmate', turn: 'b', winner: 'w', isGameOver: true, inCheck: true, fen: '',
};
const factionName = (side: PieceColor) => side === 'w' ? 'Hairy Hooligans' : 'Meatheads';

afterEach(() => {
  cleanup();
  SettingsStore.getInstance().reset();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it.each(['w', 'b'] as const)('celebrates the winner %s once and clears', winner => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const status: GameStatus = { ...mate, winner, turn: winner === 'w' ? 'b' : 'w' };
  const view = render(<GameFinale status={status} factionName={factionName} />);
  expect(view.container.textContent).toContain(factionName(winner) + ' win!');
  expect(view.container.querySelector('.finale-crest')).toBeTruthy();
  act(() => vi.advanceTimersByTime(3600));
  view.rerender(<GameFinale status={{ ...status }} factionName={factionName} />);
  expect(view.container.textContent).toBe('');
});

it.each(['stalemate', 'draw', 'threefold_repetition', 'insufficient_material'] as const)(
  'shows a neutral result for %s', status => {
    const result = { ...mate, status, winner: undefined, inCheck: false };
    const view = render(<GameFinale status={result} factionName={factionName} />);
    expect(view.container.textContent).toContain(status === 'stalemate' ? 'Stalemate' : 'Draw');
    expect(view.container.querySelector('.finale-crest')).toBeNull();
  },
);

it('honours reduced motion and disabled animations, and cancels on unmount', () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const schedule = vi.spyOn(window, 'setTimeout');
  const cancel = vi.spyOn(window, 'clearTimeout');
  const store = SettingsStore.getInstance();
  store.update({ reducedMotion: true });
  const view = render(<GameFinale status={mate} factionName={factionName} />);
  const speed = () => view.container.firstElementChild?.getAttribute('data-speed');
  expect(speed()).toBe('instant');
  act(() => store.update({ reducedMotion: false, animationEnabled: false }));
  expect(speed()).toBe('instant');
  act(() => store.update({ animationEnabled: true, animationMode: 'fast' }));
  expect(speed()).toBe('fast');
  const fast = schedule.mock.calls.findIndex(([, delay]) => delay === 2000);
  expect(fast).toBeGreaterThanOrEqual(0);
  const timer = schedule.mock.results[fast].value;
  expect(cancel).not.toHaveBeenCalledWith(timer);
  view.unmount();
  expect(cancel).toHaveBeenCalledWith(timer);
});
