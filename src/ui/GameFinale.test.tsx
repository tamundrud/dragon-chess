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
  expect(speed()).toBe('instant');
  expect(schedule.mock.calls.filter(([, delay]) => delay === 3600)).toHaveLength(1);
  const timer = schedule.mock.results[schedule.mock.calls.findIndex(([, delay]) => delay === 3600)].value;
  view.unmount();
  expect(cancel).toHaveBeenCalledWith(timer);
});

it('stops motion permanently without extending a fast result', () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const store = SettingsStore.getInstance();
  store.update({ animationMode: 'fast', animationEnabled: true, reducedMotion: false });
  const view = render(<GameFinale status={mate} factionName={factionName} />);
  expect(view.container.firstElementChild?.getAttribute('data-speed')).toBe('fast');
  act(() => vi.advanceTimersByTime(900));
  act(() => store.update({ animationEnabled: false }));
  act(() => store.update({ animationEnabled: true }));
  expect(view.container.firstElementChild?.getAttribute('data-speed')).toBe('instant');
  act(() => vi.advanceTimersByTime(1100));
  expect(view.container.textContent).toBe('');
});
