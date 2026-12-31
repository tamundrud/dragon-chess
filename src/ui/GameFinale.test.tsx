import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SettingsStore } from '../settings/SettingsStore';
import type { GameStatus, PieceColor } from '../chess/chessTypes';
import { AudioController } from '../game/audio/AudioController';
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

const actions = { onMenu: vi.fn(), onReplay: vi.fn(), origin: () => undefined, factionName };

function mountVictory(status = mate) {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const schedule = vi.spyOn(window, 'setTimeout');
  const cancel = vi.spyOn(window, 'clearTimeout');
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const view = render(<GameFinale status={status} {...actions} />);
  fireEvent.load(view.container.querySelector('img')!);
  const deadline = schedule.mock.calls.findIndex(([, ms]) => ms === 5600 || ms === 2800);
  expect(deadline).toBeGreaterThanOrEqual(0);
  return { ...view, expectCancelled: () => expect(cancel).toHaveBeenCalledWith(schedule.mock.results[deadline].value) };
}

it.each(['w', 'b'] as const)('celebrates %s once, then holds until action', winner => {
  const status: GameStatus = { ...mate, winner, turn: winner === 'w' ? 'b' : 'w' };
  const view = mountVictory(status);
  act(() => vi.advanceTimersByTime(5500));
  expect(view.getByText('Skip')).toBe(document.activeElement);
  act(() => vi.advanceTimersByTime(100));
  expect(view.getByText('Play Again')).toBe(document.activeElement);
  view.rerender(<GameFinale status={{ ...status }} {...actions} />);
  expect(view.getByText('Play Again')).toBe(document.activeElement);
  act(() => vi.advanceTimersByTime(60000));
  expect(view.getByText(factionName(winner) + ' win!')).toBeTruthy();
  expect(view.getByText('Play Again')).toBe(document.activeElement);
  expect(view.getByText('Main Menu')).toBeTruthy();
});

it.each([
  ['stalemate', 'Stalemate'],
  ['draw', 'Draw by the fifty-move rule'],
  ['threefold_repetition', 'Draw by threefold repetition'],
  ['insufficient_material', 'Draw by insufficient material'],
] as const)(
  'shows a neutral result for %s', (status, reason) => {
    const result = { ...mate, status, winner: undefined, inCheck: false };
    const view = render(<GameFinale status={result} {...actions} />);
    expect(view.getByText(reason)).toBeTruthy();
    expect(view.container.querySelector('dialog')).toBeNull();
  },
);

it('latches reduced motion and cancels the deadline', () => {
  const view = mountVictory();
  act(() => SettingsStore.getInstance().update({ reducedMotion: true }));
  act(() => SettingsStore.getInstance().update({ reducedMotion: false }));
  expect(view.getByText('Play Again')).toBeTruthy();
  view.expectCancelled();
});

it('cancels a fast result on unmount', () => {
  SettingsStore.getInstance().update({ animationMode: 'fast' });
  const view = mountVictory();
  act(() => vi.advanceTimersByTime(2700));
  expect(view.getByText('Skip')).toBeTruthy();
  view.unmount();
  view.expectCancelled();
});

it('settles silently when the image stalls and never restarts after a late load', () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const view = render(<GameFinale status={mate} {...actions} />);
  expect(view.getByText('Skip')).toBeTruthy();
  act(() => vi.advanceTimersByTime(2500));
  fireEvent.load(view.container.querySelector('img')!);
  expect(view.getByText('Play Again')).toBe(document.activeElement);
  expect(view.queryByText('Skip')).toBeNull();
});

it('cancels the mate signal on early Skip and ignores a late image', () => {
  const audio = AudioController.getInstance();
  const stop = vi.spyOn(audio, 'stopFinale');
  const play = vi.spyOn(audio, 'playFinale');
  const view = render(<GameFinale status={mate} {...actions} />);
  fireEvent.click(view.getByText('Skip'));
  fireEvent.load(view.container.querySelector('img')!);
  expect(stop).toHaveBeenCalledOnce();
  expect(play).not.toHaveBeenCalled();
  expect(view.getByText('Play Again')).toBe(document.activeElement);
  expect(fireEvent.keyDown(document.activeElement!, { key: 'Enter', repeat: true })).toBe(false);
});
