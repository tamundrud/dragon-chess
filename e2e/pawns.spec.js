import { test, expect, activate, openGame, expectTurn, expectCanvasSized, captureScreenshot } from './helpers.js';
import { pawnCaptures, playPawnCapture, waitForPawnPhase } from './pawnFixtures.js';

for (const capture of pawnCaptures) {
  test(`${capture.faction} capture survives rotation, completes, and can be undone and skipped`, async ({ page }, info) => {
    await openGame(page, { pausedClock: true });
    const art = page.waitForResponse(response => response.url().endsWith(`/art/batch6/${capture.faction}.webp`) && response.ok());
    await playPawnCapture(page, capture);
    await art;
    await expectTurn(page, capture.before);
    await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled();

    const viewport = page.viewportSize();
    await page.setViewportSize({ width: viewport.height, height: viewport.width });
    await waitForPawnPhase(page, 'attacking', expect);
    await waitForPawnPhase(page, 'impact', expect);
    await expectCanvasSized(page);
    await captureScreenshot(page, info, `${capture.faction}-impact-rotated`);
    await waitForPawnPhase(page, 'recovering', expect);
    await page.setViewportSize(viewport);
    await waitForPawnPhase(page, 'idle', expect);
    await expectTurn(page, capture.after);

    await activate(page.getByRole('button', { name: 'Undo', exact: true }));
    await expectTurn(page, capture.before);
    await playPawnCapture(page, { squares: capture.squares.slice(-2) });
    await waitForPawnPhase(page, 'attacking', expect);
    await page.keyboard.press('Escape');
    await page.clock.runFor(2300);
    await expect(page.locator('#game-ui')).toHaveAttribute('data-attack-state', 'idle');
    await expectTurn(page, capture.after);
  });
}

for (const mode of [
  { name: 'Fast', settings: { animationMode: 'fast' }, plays: true, budget: 740 },
  { name: 'reduced motion', settings: { reducedMotion: true }, plays: true, budget: 1070 },
  { name: 'Instant', settings: { animationMode: 'instant' }, plays: false },
  { name: 'off', settings: { animationEnabled: false }, plays: false },
]) {
  test(`Meathead capture preserves the legal result with ${mode.name}`, async ({ page }) => {
    await page.addInitScript(settings => {
      localStorage.setItem('dragon_chess_settings_v1', JSON.stringify(settings));
    }, mode.settings);
    const requests = [];
    page.on('request', request => { if (request.url().includes('/art/batch6/')) requests.push(request.url()); });
    await openGame(page, { pausedClock: true });
    await playPawnCapture(page, pawnCaptures[1]);
    if (mode.plays) {
      await waitForPawnPhase(page, 'impact', expect);
      await page.clock.runFor(mode.budget);
      await waitForPawnPhase(page, 'idle', expect);
      expect(requests.some(url => url.endsWith('/meathead.webp'))).toBe(true);
    } else {
      expect(requests).toEqual([]);
    }
    await expect(page.locator('#game-ui')).toHaveAttribute('data-attack-state', 'idle');
    await expectTurn(page, 'white');
    await activate(page.getByRole('button', { name: 'Undo', exact: true }));
    await expectTurn(page, 'black');
  });
}

for (const path of ['skip', 'fail', 'abort']) {
  test(`cold pawn atlas loads leave the game playable after ${path}`, async ({ page }) => {
    await openGame(page, { pausedClock: true });
    const held = [];
    const routePattern = '**/art/batch6/*.webp';
    await page.route(routePattern, route => { held.push(route); });
    const capture = pawnCaptures[0];
    await playPawnCapture(page, capture);
    await expect.poll(() => held.length).toBe(2);
    await expect(page.locator('#game-ui')).toHaveAttribute('data-attack-state', 'preparing');
    await expect(page.locator('#undo-btn')).toBeDisabled();
    await expect(page.locator('#restart-btn')).toBeDisabled();
    await expectTurn(page, 'white');
    const required = held.find(route => route.request().url().endsWith('/hooligan.webp'));
    if (path === 'skip') await page.keyboard.press('Escape');
    if (path === 'fail') await required.abort();
    if (path === 'abort') await activate(page.getByRole('button', { name: 'Back to menu' }));
    if (path === 'fail' || path === 'skip') {
      // Prove immediate completion before releasing the routes or advancing the atlas deadline.
      await expect(page.locator('#game-ui')).toHaveAttribute('data-attack-state', 'idle');
      await expectTurn(page, 'black');
    }
    await Promise.allSettled(held.filter(route => path !== 'fail' || route !== required).map(route => route.continue()));
    await page.unroute(routePattern);

    if (path === 'abort') {
      await activate(page.getByRole('button', { name: 'New Game' }));
      await expect.poll(async () => {
        await page.clock.runFor(32);
        return page.locator('#game-ui').getAttribute('data-game-ready');
      }).toBe('true');
    }
    await page.clock.runFor(4400);
    await expect(page.locator('#game-ui')).toHaveAttribute('data-attack-state', 'idle');
    await expectTurn(page, path === 'abort' ? 'white' : 'black');
    if (path !== 'abort') {
      await activate(page.getByRole('button', { name: 'Undo', exact: true }));
      await expectTurn(page, 'white');
    }
    if (path === 'skip') {
      await activate(page.locator('#restart-btn'));
      await expectTurn(page, 'white');
      await playPawnCapture(page, { squares: capture.squares.slice(0, 2) });
      await expectTurn(page, 'black');
      await playPawnCapture(page, { squares: capture.squares.slice(2, 4) });
      await expectTurn(page, 'white');
    }
    await playPawnCapture(page, path === 'abort' ? capture : { squares: capture.squares.slice(-2) });
    await waitForPawnPhase(page, 'impact', expect);
    await waitForPawnPhase(page, 'idle', expect);
    await expectTurn(page, 'black');
  });
}

test('a pawn capture starts while optional bishop artwork is stalled', async ({ page }) => {
  await openGame(page, { pausedClock: true });
  const held = [];
  await page.route('**/art/bishops/killer-ready.webp', route => { held.push(route); });
  await playPawnCapture(page, { squares: ['d2', 'd4', 'e7', 'e5', 'a2', 'a3', 'f8', 'c5', 'd4', 'c5'] });
  await expect.poll(() => held.length).toBe(1);
  await page.clock.runFor(1150);
  await waitForPawnPhase(page, 'impact', expect);
  await waitForPawnPhase(page, 'idle', expect);
  await expectTurn(page, 'black');
  await Promise.allSettled(held.map(route => route.continue()));
  await page.clock.runFor(1000);
  await expect(page.locator('#game-ui')).toHaveAttribute('data-attack-state', 'idle');
});

test('a pawn capture loads the illustrated Common or Garden Dragon defender', async ({ page }, info) => {
  await openGame(page, { pausedClock: true });
  const dragonArt = page.waitForResponse(response => response.ok() && response.url().endsWith('/art/batch4/common_or_garden-ready.webp'));
  await playPawnCapture(page, { squares: ['g2', 'g4', 'h7', 'h5', 'g4', 'g5', 'h8', 'h6', 'g5', 'h6'] });
  await dragonArt;
  await waitForPawnPhase(page, 'impact', expect);
  await captureScreenshot(page, info, 'hooligan-captures-illustrated-rook');
  await waitForPawnPhase(page, 'idle', expect);
  await expectTurn(page, 'black');
});
