import { expect, expectTurn, openGame, tapSquare, test } from './helpers.js';

test('holding Enter on Skip keeps the final position until a fresh activation', async ({ page }) => {
  await openGame(page, { pausedClock: true });
  for (const square of ['f2', 'f3', 'e7', 'e5', 'g2', 'g4', 'd8', 'h4']) {
    await tapSquare(page, square);
    await page.clock.runFor(32);
  }
  const dialog = page.getByRole('dialog', { name: 'Meatheads win by checkmate' });
  await expect(dialog.getByRole('button', { name: 'Skip' })).toBeFocused();
  await page.keyboard.down('Enter');
  const replay = dialog.getByRole('button', { name: 'Play Again' });
  await expect(replay).toBeFocused();
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(replay).toBeFocused();
  await expect(page.locator('#undo-btn')).toBeDisabled();
  await page.keyboard.press('Enter');
  await expectTurn(page, 'white');
});
