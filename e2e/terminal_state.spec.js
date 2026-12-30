import { activate, captureScreenshot, expect, expectTurn, openGame, tapSquare, test } from './helpers.js';

async function play(page, from, to) {
  for (const square of [from, to]) {
    await tapSquare(page, square);
    await page.clock.runFor(32);
  }
}

for (const recovery of ['Restart', 'New Game']) {
  test(`threefold draw rejects e4 until ${recovery}`, async ({ page }, testInfo) => {
    await openGame(page, { pausedClock: true });
    const banner = page.locator('#game-status-banner .chess-faction-turn');
    const undo = page.locator('#undo-btn');
    for (let cycle = 1; cycle <= 2; cycle++) {
      await play(page, 'g1', 'f3');
      await expectTurn(page, 'black');
      await play(page, 'g8', 'f6');
      await expectTurn(page, 'white');
      await play(page, 'f3', 'g1');
      await expectTurn(page, 'black');
      await play(page, 'f6', 'g8');
      if (cycle === 1) {
        await expectTurn(page, 'white');
        await expect(undo).toBeEnabled();
      }
    }
    await expect(banner).toHaveText('Draw');
    await expect(undo).toBeDisabled();
    await play(page, 'e2', 'e4');
    await expect(banner).toHaveText('Draw');
    await expect(undo).toBeDisabled();
    await expect(page.locator('#game-ui')).toHaveAttribute('data-attack-state', 'idle');
    await expect(page.locator('.game-finale[data-side=draw]')).toContainText('Draw');
    await captureScreenshot(page, testInfo, 'draw-after-e4-attempt');

    if (recovery === 'Restart') {
      await activate(page.locator('#restart-btn'));
    } else {
      await activate(page.locator('#back-menu-btn'));
      await activate(page.getByRole('button', { name: 'New Game' }));
      await expect(page.locator('#game-ui')).toHaveAttribute('data-game-ready', 'true');
    }
    await page.clock.runFor(32);
    await expectTurn(page, 'white');
    await expect(undo).toBeEnabled();
    await play(page, 'e2', 'e4');
    await expectTurn(page, 'black');
  });
}
