import { test, expect, activate, openGame, tapSquare, expectTurn, expectCanvasSized, captureScreenshot } from './helpers.js';

async function play(page, squares) {
  for (const square of squares.split(' ')) {
    await tapSquare(page, square);
    await page.clock.runFor(32);
  }
}

for (const action of ['skip', 'leave', 'finish']) {
  test(`held One Eye allows opening moves, promotes once and supports ${action}`, async ({ page }, info) => {
    const held = [];
    await page.route('**/art/knights/one_eye.webp', route => { held.push(route); });
    await openGame(page, { pausedClock: true });
    expect(held).toHaveLength(0);
    await play(page, 'g1 f3');
    await expectTurn(page, 'black');
    await expect.poll(() => held.length).toBe(1);
    if (action === 'finish') {
      await activate(page.getByRole('button', { name: 'Settings', exact: true }));
      await activate(page.getByLabel('Mute Sound Effects'));
      await activate(page.locator('#save-settings-btn'));
    }
    await play(page, 'e7 e5 f3 e5');
    const ui = page.locator('#game-ui');
    await expect(ui).toHaveAttribute('data-attack-state', 'preparing');
    await expect(page.locator('#undo-btn')).toBeDisabled();
    await expect(page.locator('#restart-btn')).toBeDisabled();
    await play(page, 'd2 d4');
    await expectTurn(page, 'white');
    const original = page.viewportSize();
    await page.setViewportSize({ width: original.height, height: original.width });
    await page.clock.runFor(96);
    await expectCanvasSized(page);
    await expect(ui).toHaveAttribute('data-attack-state', 'preparing');
    await captureScreenshot(page, info, 'held-rotated');
    if (action === 'skip') {
      await page.keyboard.press('Escape');
      await expectTurn(page, 'black');
    } else if (action === 'leave') {
      await activate(page.locator('#back-menu-btn'));
      await activate(page.locator('#new-game-btn'));
      await expect(ui).toHaveAttribute('data-game-ready', 'true', { timeout: 30000 });
    }
    expect(held).toHaveLength(1);
    if (action === 'finish') {
      await held[0].continue();
      const response = await held[0].request().response();
      expect(response?.ok()).toBe(true);
      expect(await response.finished()).toBeNull();
      // The response may finish before Phaser installs the measured canvas cuts.
      // Use the same read-only manager lookup as the PR #28 probe.
      await expect.poll(() => ui.evaluate(el => {
        let fiber = el[Object.keys(el).find(key => key.startsWith('__reactFiber$'))];
        for (; fiber; fiber = fiber.return) {
          for (let hook = fiber.memoizedState; hook; hook = hook.next) {
            const manager = hook.memoizedState?.current;
            if (manager?.game?.scene && manager.controller?.getFen) {
              return manager.game.textures.exists('knight-one_eye-2');
            }
          }
        }
        return false;
      })).toBe(true);
      // Advance inside One Eye's 850–1330 ms strike. Software rendering can
      // take longer than the assertion window to simulate a second of frames.
      await page.clock.runFor(1088);
      await expect(ui).toHaveAttribute('data-attack-state', 'attacking');
      await page.setViewportSize(original);
      await page.clock.runFor(96);
      await expectCanvasSized(page);
      await captureScreenshot(page, info, 'one-eye-after-hold');
    } else {
      await Promise.allSettled(held.map(route => route.continue()));
    }
    await page.clock.runFor(5000);
    await expect(ui).toHaveAttribute('data-attack-state', 'idle');
    await expectTurn(page, action === 'leave' ? 'white' : 'black');
    expect(held).toHaveLength(1);
  });
}

for (const [animationEnabled, animationMode, reducedMotion] of [
  [false, 'normal', false], [true, 'instant', false], [true, 'fast', false], [true, 'normal', true],
]) {
  test(`arena speculation enabled=${animationEnabled} mode=${animationMode} reduced=${reducedMotion}`, async ({ page }) => {
    await page.addInitScript(settings => localStorage.setItem('dragon_chess_settings_v1', JSON.stringify(settings)),
      { animationEnabled, animationMode, reducedMotion, attackPresentation: 'arena' });
    const requests = [];
    page.on('request', req => {
      if (/\/art\/(knights|fireworm|batch6)\/.*webp/.test(req.url())) requests.push(req.url().split('/').pop());
    });
    await openGame(page, { pausedClock: true });
    expect(requests).toEqual([]);
    await play(page, 'a2 a3 b8 c6 d2 d4 c6 d4');
    if (!animationEnabled || animationMode === 'instant') {
      await expectTurn(page, 'white');
      expect(requests).toEqual([]);
    } else {
      await expect.poll(() => requests.slice().sort()).toEqual(['cove.webp', 'driller_dragon.webp', 'hooligan.webp']);
      await page.keyboard.press('Escape');
      await expectTurn(page, 'white');
    }
  });
}
