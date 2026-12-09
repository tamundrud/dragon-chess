import { test, expect, activate, openGame, tapSquare, expectTurn, expectFits, expectCanvasSized, captureScreenshot } from './helpers.js';

test('menu, game and settings fit the viewport with reachable controls', async ({ page }, testInfo) => {
  await page.goto('/');
  await expectFits(page);
  await captureScreenshot(page, testInfo, 'menu');
  await activate(page.getByRole('button', { name: 'Settings', exact: true }));
  await expectFits(page);
  await activate(page.getByRole('button', { name: 'Done', exact: true }));
  await activate(page.getByRole('button', { name: 'New Game' }));
  await expect(page.locator('#game-ui')).toHaveAttribute('data-game-ready', 'true');
  await expectFits(page);
  await expect(page.locator('#game-status-banner')).toBeVisible();
  await captureScreenshot(page, testInfo, 'board');
  for (const selector of ['#back-menu-btn', '#game-settings-btn', '#undo-btn', '#restart-btn']) {
    const box = await page.locator(selector).boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height);
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  await activate(page.getByRole('button', { name: 'Settings', exact: true }));
  await expectFits(page);
  await activate(page.getByRole('button', { name: 'Done', exact: true }));
  await expect(page.locator('#settings-modal')).toHaveCount(0);
  await activate(page.locator('#game-settings-btn'));
  await captureScreenshot(page, testInfo, 'settings');
  await activate(page.getByRole('button', { name: 'Close settings' }));
  await expect(page.locator('#settings-modal')).toHaveCount(0);
});

test('legal moves, Undo, Restart and settings remain usable', async ({ page }) => {
  await openGame(page);
  await tapSquare(page, 'e2');
  await tapSquare(page, 'e5'); // Illegal pawn move must not advance the turn.
  await expectTurn(page, 'white');
  await tapSquare(page, 'e2');
  await tapSquare(page, 'e4');
  await expectTurn(page, 'black');
  await activate(page.getByRole('button', { name: 'Undo', exact: true }));
  await expectTurn(page, 'white');
  await tapSquare(page, 'e2');
  await tapSquare(page, 'e4');
  await expectTurn(page, 'black');
  await activate(page.getByRole('button', { name: 'Restart', exact: true }));
  await expectTurn(page, 'white');
  // This pawn can move again only if Restart restored the initial position.
  await tapSquare(page, 'e2');
  await tapSquare(page, 'e4');
  await expectTurn(page, 'black');
  await tapSquare(page, 'd7');
  await tapSquare(page, 'd5');
  await expectTurn(page, 'white');

  await activate(page.getByRole('button', { name: 'Settings', exact: true }));
  await activate(page.getByRole('button', { name: 'instant', exact: true }));
  await activate(page.getByLabel('Reduced Motion', { exact: true }));
  await activate(page.getByRole('button', { name: 'Done', exact: true }));
  await tapSquare(page, 'e4');
  await tapSquare(page, 'd5');
  await expect(page.locator('#game-ui')).toHaveAttribute('data-attack-state', 'idle');
  await expectTurn(page, 'black');
  await activate(page.getByRole('button', { name: 'Undo', exact: true }));
  await expectTurn(page, 'white');
  await activate(page.getByRole('button', { name: 'Settings', exact: true }));
  await expect(page.getByRole('button', { name: 'instant', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Reduced Motion', { exact: true })).toBeChecked();
  await activate(page.getByRole('button', { name: 'Reset Defaults' }));
  await expect(page.getByRole('button', { name: 'normal', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Reduced Motion', { exact: true })).not.toBeChecked();
  await activate(page.getByRole('button', { name: 'Done', exact: true }));
  await activate(page.getByRole('button', { name: 'Back to menu' }));
  await activate(page.getByRole('button', { name: 'New Game' }));
  await expect(page.locator('#game-ui')).toHaveAttribute('data-game-ready', 'true');
  await tapSquare(page, 'e2');
  await tapSquare(page, 'e4');
  await expectTurn(page, 'black');
});

test('touch input survives portrait and landscape rotation without a second canvas', async ({ page, isMobile }, testInfo) => {
  test.skip(!isMobile, 'Touch orientation coverage runs on emulated phones and tablet.');
  await page.addInitScript(() => {
    window.canvasTouches = 0;
    document.addEventListener('touchstart', event => {
      if (event.isTrusted && event.target instanceof HTMLCanvasElement) window.canvasTouches++;
    }, true);
  });
  await openGame(page);
  await tapSquare(page, 'e2');
  await tapSquare(page, 'e4');
  await expectTurn(page, 'black');
  expect(await page.evaluate(() => window.canvasTouches)).toBe(2);
  const original = page.viewportSize();
  await page.setViewportSize({ width: original.height, height: original.width });
  await expectFits(page);
  await expectCanvasSized(page);
  await expect(page.locator('#phaser-container canvas')).toHaveCount(1);
  await tapSquare(page, 'd7');
  await tapSquare(page, 'd5');
  await expectTurn(page, 'white');
  await captureScreenshot(page, testInfo, 'rotated-board');
  await page.setViewportSize(original);
  await expectFits(page);
  await expectCanvasSized(page);
  await tapSquare(page, 'g1');
  await tapSquare(page, 'f3');
  await expectTurn(page, 'black');
  expect(await page.evaluate(() => window.canvasTouches)).toBe(6);
  await expect(page.locator('#phaser-container canvas')).toHaveCount(1);
});

test('settings uses a modal focus boundary and preserves disabled values and the game', async ({ page }) => {
  await openGame(page);
  await tapSquare(page, 'e2');
  const opener = page.locator('#game-settings-btn');
  await activate(opener);
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  const close = dialog.getByRole('button', { name: 'Close settings' });
  await expect(close).toBeFocused();
  const fast = dialog.locator('#mode-btn-fast');
  const animations = dialog.getByLabel('Battle Animations', { exact: true });
  const volume = dialog.getByRole('slider', { name: 'Sound Effects Volume' });
  const mute = dialog.getByLabel('Mute Sound Effects', { exact: true });
  await activate(fast);
  await activate(animations);
  await expect(fast).toBeDisabled();
  await expect(fast).toHaveAttribute('aria-pressed', 'true');
  await volume.fill('0.35');
  await activate(mute);
  await expect(volume).toBeDisabled();
  await expect(volume).toHaveValue('0.35');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
  await tapSquare(page, 'e4');
  await expectTurn(page, 'black');
  await page.reload();
  await activate(page.locator('#open-settings-btn'));
  await expect(animations).not.toBeChecked();
  await expect(fast).toHaveAttribute('aria-pressed', 'true');
  await expect(mute).toBeChecked();
  await expect(volume).toHaveValue('0.35');
  await activate(animations);
  await expect(fast).toBeEnabled();
  await expect(fast).toHaveAttribute('aria-pressed', 'true');
  await activate(mute);
  await expect(volume).toBeEnabled();
  await expect(volume).toHaveValue('0.35');
});

test('paintings can fail to load without blocking play or short landscape settings', async ({ page }) => {
  const blocked = new Set();
  await page.route('**/art/environment/*.webp', async route => {
    blocked.add(new URL(route.request().url()).pathname);
    await route.abort();
  });
  await page.setViewportSize({ width: 800, height: 360 });
  await openGame(page);
  await expect.poll(() => blocked.size).toBe(2);
  await tapSquare(page, 'h2');
  await tapSquare(page, 'h4');
  await expectTurn(page, 'black');
  await activate(page.locator('#game-settings-btn'));
  await page.evaluate(() => { document.documentElement.style.fontSize = '22px'; });
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  const done = dialog.getByRole('button', { name: 'Done' });
  const body = dialog.locator('.storybook-settings-body');
  expect(await body.evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true);
  await expect(done).toBeInViewport({ ratio: 1 });
  const slider = dialog.getByRole('slider', { name: 'Sound Effects Volume' });
  await slider.scrollIntoViewIfNeeded();
  await expect(slider).toBeInViewport();
  await expect(done).toBeInViewport({ ratio: 1 });
  await activate(done);
  await expectTurn(page, 'black');
});

test('the board labels and controls stay apart on narrow screens and with larger text', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-360-portrait', 'This case sweeps explicit viewports on one phone project.');
  await openGame(page);
  for (const [width, height, fontSize] of [[320, 568, 16], [360, 560, 16], [360, 800, 22], [640, 400, 16]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(size => { document.documentElement.style.fontSize = `${size}px`; }, fontSize);
    await expectCanvasSized(page);
    const overlaps = await page.locator(
      '.chess-game-header > *, .chess-faction, .chess-game-controls > button',
    ).evaluateAll(elements => {
      const boxes = elements.map(element => element.getBoundingClientRect());
      return boxes.some((box, index) => boxes.slice(index + 1).some(other =>
        box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top,
      ));
    });
    expect(overlaps, `controls and labels at ${width} × ${height} and ${fontSize}px root text`).toBe(false);
  }
});
