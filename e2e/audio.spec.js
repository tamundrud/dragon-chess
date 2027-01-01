import { activate, captureScreenshot, expect, expectTurn, openGame, tapCanvas, tapSquare, test } from './helpers.js';

test.describe.configure({ timeout: 240_000 });

async function playSquares(page, squares) {
  for (const square of squares) {
    await tapSquare(page, square);
    await page.clock.runFor(32);
  }
}

async function observeAudio(page, holdUntilSkip = null) {
  await page.addInitScript(heldCue => {
    const fileBytes = new WeakMap();
    const decoded = new WeakMap();
    const arrayBuffer = Response.prototype.arrayBuffer;
    Response.prototype.arrayBuffer = async function () {
      const bytes = await arrayBuffer.call(this);
      const name = this.url.match(/\/assets\/audio\/([^/]+)\.mp3$/)?.[1];
      if (name) fileBytes.set(bytes, name);
      return bytes;
    };
    window.audioEvents = [];
    const decode = AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData = async function (bytes) {
      const name = fileBytes.get(bytes);
      const buffer = await decode.call(this, bytes);
      if (name) {
        decoded.set(buffer, name);
        window.audioEvents.push(['decode', name]);
      }
      return buffer;
    };
    for (const action of ['start', 'stop']) {
      const original = AudioBufferSourceNode.prototype[action];
      AudioBufferSourceNode.prototype[action] = function (...args) {
        const name = decoded.get(this.buffer);
        // Playwright pauses Phaser but Web Audio runs in real time. Keep the
        // cancellation fixture alive until the browser delivers the Skip key.
        if (heldCue && name === heldCue && action === 'start') this.loop = true;
        original.apply(this, args);
        if (name) window.audioEvents.push([action, name]);
      };
    }
  }, holdUntilSkip);
}

function events(page, action, name) {
  return page.evaluate(([action, name]) =>
    window.audioEvents.filter(event => event[0] === action && event[1] === name).length, [action, name]);
}

test('independent effects and music controls persist and keep optional media off by default', async ({ page }) => {
  await observeAudio(page);
  await openGame(page, { pausedClock: true });
  await expect.poll(() => events(page, 'decode', 'move')).toBe(1);
  expect(await events(page, 'decode', 'lyre')).toBe(0);
  expect(await events(page, 'decode', 'hearth')).toBe(0);
  await playSquares(page, ['e2', 'e4']);
  await expectTurn(page, 'black');
  await expect.poll(() => events(page, 'start', 'move')).toBe(1);

  await activate(page.locator('#game-settings-btn'));
  const dialog = page.getByRole('dialog');
  await activate(dialog.getByLabel('Mute Sound Effects', { exact: true }));
  await activate(dialog.getByLabel('Background Music', { exact: true }));
  await activate(dialog.getByLabel('Environmental Ambience', { exact: true }));
  await expect.poll(() => events(page, 'start', 'lyre')).toBe(1);
  await expect.poll(() => events(page, 'start', 'hearth')).toBe(1);
  await expect(dialog.getByLabel('Sound Effects Volume')).toBeDisabled();
  await expect(dialog.getByLabel('Music Volume')).toBeEnabled();
  await activate(dialog.getByRole('button', { name: 'Done' }));
  await playSquares(page, ['e7', 'e5']);
  await expectTurn(page, 'white');
  expect(await events(page, 'start', 'move_alt')).toBe(0);
  expect(await events(page, 'stop', 'lyre')).toBe(0);
  await activate(page.locator('#game-settings-btn'));
  await dialog.getByLabel('Music Volume').fill('0.25');
  await activate(dialog.getByLabel('Mute Music', { exact: true }));
  await expect.poll(() => events(page, 'stop', 'lyre')).toBe(1);
  await expect.poll(() => events(page, 'stop', 'hearth')).toBe(1);
  await expect(dialog.getByLabel('Music Volume')).toBeDisabled();

  await page.reload();
  await activate(page.getByRole('button', { name: 'New Game' }));
  await expect(page.locator('#game-ui')).toHaveAttribute('data-game-ready', 'true', { timeout: 30000 });
  await activate(page.locator('#game-settings-btn'));
  await expect(dialog.getByLabel('Mute Sound Effects', { exact: true })).toBeChecked();
  await expect(dialog.getByLabel('Mute Music', { exact: true })).toBeChecked();
  await expect(dialog.getByLabel('Music Volume')).toHaveValue('0.25');
});

test('Skip stops Fireworm and commits once while ambience keeps playing', async ({ page }) => {
  await observeAudio(page, 'flame');
  await page.addInitScript(() => localStorage.setItem('dragon_chess_settings_v1', JSON.stringify({ ambienceEnabled: true })));
  await openGame(page, { pausedClock: true });
  await expect.poll(() => events(page, 'start', 'hearth')).toBe(1);
  await playSquares(page, ['a2', 'a4', 'b7', 'b5', 'a1', 'a3', 'b5', 'b4', 'a3', 'b3', 'h7', 'h6', 'b3', 'b4']);

  await expect.poll(() => events(page, 'decode', 'flame')).toBe(1);
  const game = page.locator('#game-ui');
  await expect.poll(async () => {
    await page.clock.runFor(48);
    return game.getAttribute('data-attack-state');
  }, { timeout: 30_000, intervals: [0] }).toBe('attacking');
  await expect.poll(() => events(page, 'start', 'flame')).toBe(1);
  await page.keyboard.press('Escape');
  await page.clock.runFor(32);
  await expectTurn(page, 'black');
  await expect(game).toHaveAttribute('data-attack-state', 'idle');
  expect(await events(page, 'stop', 'flame')).toBe(1);
  expect(await events(page, 'stop', 'hearth')).toBe(0);
  await page.clock.runFor(3500);
  expect(await events(page, 'start', 'firework_hit')).toBe(0);
  await activate(page.getByRole('button', { name: 'Undo' }));
  await expectTurn(page, 'white');
});

const foolsMate = ['f2', 'f3', 'e7', 'e5', 'g2', 'g4', 'd8', 'h4'];
const finaleButton = (page, name) => page.getByRole('dialog').getByRole('button', { name });

async function expectCelebration(page, side) {
  const dialog = page.locator(`dialog.game-finale[data-side=${side}]:modal`);
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('data-ready', 'true');
  await expect(dialog.getByRole('status')).toHaveText(
    side === 'w' ? 'Hairy Hooligans win by checkmate' : 'Meatheads win by checkmate',
  );
  await expect(page.getByRole('status')).toHaveCount(1);
  await expect(page.locator('#undo-btn')).toBeDisabled();
  const skip = finaleButton(page, 'Skip');
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport({ ratio: 1 });
  const box = await skip.boundingBox();
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
}

async function expectPortrait(page, winner) {
  await expect(finaleButton(page, 'Skip')).toHaveCount(0);
  await expect(page.getByRole('dialog')).toContainText(winner + ' win!');
  await expect(finaleButton(page, 'Play Again')).toBeFocused();
  for (const name of ['Play Again', 'Main Menu']) {
    await expect(finaleButton(page, name)).toBeInViewport({ ratio: 1 });
  }
}

// Advance the same clock as the production timeline, including the board transition.
async function watchFinale(page, info, winner) {
  const poses = new Set();
  for (const [beat, elapsed] of [
    ['transition', 300], ['anticipation', 850], ['launch', 900],
    ['surprise', 850], ['fireworks', 1150], ['settle', 1250],
  ]) {
    await page.clock.fastForward(elapsed - 20);
    await page.clock.runFor(20);
    await expect(finaleButton(page, 'Skip')).toBeVisible();
    if (['anticipation', 'surprise', 'fireworks'].includes(beat)) {
      poses.add(await page.locator('.victory-painting img').evaluate(img => getComputedStyle(img).transform));
    }
    await captureScreenshot(page, info, winner + '-' + beat);
  }
  expect(poses.size).toBe(3);
  await page.clock.runFor(400);
  await expectPortrait(page, winner);
  await captureScreenshot(page, info, winner + '-portrait');
  await page.clock.fastForward(15000);
  await expectPortrait(page, winner);
}

test('checkmate supersedes check and holds the Meatheads victory until Play Again', async ({ page }, info) => {
  await observeAudio(page);
  await openGame(page, { pausedClock: true });
  await expect.poll(() => events(page, 'decode', 'victory_b')).toBe(1);
  await playSquares(page, foolsMate);
  await expectCelebration(page, 'b');
  await watchFinale(page, info, 'Meatheads');
  expect(await events(page, 'start', 'check')).toBe(0);
  expect(await events(page, 'start', 'mate')).toBe(1);
  expect(await events(page, 'start', 'victory_b')).toBe(1);
  expect(await events(page, 'start', 'victory_w')).toBe(0);
  await activate(finaleButton(page, 'Play Again'));
  await expectTurn(page, 'white');
  await expect(page.locator('.game-finale')).toHaveCount(0);
  await playSquares(page, ['e2', 'e4']);
  await expectTurn(page, 'black');
});

test('fast victory survives rotation and reaches the portrait at 2.8 seconds', async ({ page }) => {
  await observeAudio(page);
  await page.addInitScript(() => localStorage.setItem('dragon_chess_settings_v1', JSON.stringify({ animationMode: 'fast' })));
  await openGame(page, { pausedClock: true });
  await expect.poll(() => events(page, 'decode', 'victory_b_fast')).toBe(1);
  await playSquares(page, foolsMate);
  await expectCelebration(page, 'b');
  await page.clock.fastForward(1400);
  const { width, height } = page.viewportSize();
  await page.setViewportSize({ width: height, height: width });
  await page.clock.fastForward(1250);
  await expectCelebration(page, 'b');
  await page.clock.runFor(200);
  await expectPortrait(page, 'Meatheads');
  expect(await events(page, 'start', 'victory_b_fast')).toBe(1);
  expect(await events(page, 'start', 'victory_b')).toBe(0);
});

test('muted victory can be skipped by touch or click without replay', async ({ page }) => {
  await observeAudio(page);
  await page.addInitScript(() => localStorage.setItem('dragon_chess_settings_v1', JSON.stringify({ effectsMuted: true })));
  await openGame(page, { pausedClock: true });
  await playSquares(page, foolsMate);
  await expectCelebration(page, 'b');
  await activate(finaleButton(page, 'Skip'));
  await expectPortrait(page, 'Meatheads');
  await page.clock.fastForward(6000);
  await expectPortrait(page, 'Meatheads');
  expect(await events(page, 'start', 'victory_b')).toBe(0);
});

for (const settings of [{ reducedMotion: true }, { animationEnabled: false }, { animationMode: 'instant' }]) {
  test(`checkmate shows a still immediately with ${JSON.stringify(settings)}`, async ({ page }) => {
    await observeAudio(page);
    await page.addInitScript(value => localStorage.setItem('dragon_chess_settings_v1', JSON.stringify(value)), settings);
    await openGame(page, { pausedClock: true });
    await playSquares(page, foolsMate);
    await expectPortrait(page, 'Meatheads');
    expect(await events(page, 'start', 'victory_b')).toBe(0);
  });
}

test('a late move sample stays silent while the move commits', async ({ page }) => {
  await observeAudio(page);
  let release;
  const audioHeld = new Promise(resolve => { release = resolve; });
  await page.route('**/assets/audio/move.mp3', async route => {
    await audioHeld;
    await route.continue();
  });
  try {
    await openGame(page, { pausedClock: true });
    await expect.poll(() => events(page, 'decode', 'select')).toBe(1);
    await playSquares(page, ['e2', 'e4']);
    await expectTurn(page, 'black');
    expect(await events(page, 'decode', 'move')).toBe(0);
  } finally {
    release();
  }
  await expect.poll(() => events(page, 'decode', 'move')).toBe(1);
  expect(await events(page, 'start', 'move')).toBe(0);
});

test('backgrounding stops ambience and foregrounding restores one loop', async ({ page }) => {
  await observeAudio(page);
  await page.addInitScript(() => localStorage.setItem('dragon_chess_settings_v1', JSON.stringify({ ambienceEnabled: true })));
  await openGame(page, { pausedClock: true });
  await expect.poll(() => events(page, 'start', 'hearth')).toBe(1);

  // Playwright emulates a focused page even when another tab is in front.
  const visibility = hidden => page.evaluate(value => {
    Object.defineProperty(document, 'hidden', { configurable: true, value });
    document.dispatchEvent(new Event('visibilitychange'));
    if (!value) delete document.hidden;
  }, hidden);

  for (let i = 1; i <= 2; i++) {
    await visibility(true);
    expect(await events(page, 'stop', 'hearth')).toBe(i);
    expect(await events(page, 'start', 'hearth')).toBe(i);
    await visibility(false);
    await expect.poll(() => events(page, 'start', 'hearth')).toBe(i + 1);
  }
  const harbor = await events(page, 'start', 'harbor');
  await activate(page.locator('#back-menu-btn'));
  await expect.poll(() => events(page, 'stop', 'hearth')).toBe(3);
  await expect.poll(() => events(page, 'start', 'harbor')).toBe(harbor + 1);
  await visibility(true);
  await visibility(false);
  await expect.poll(() => events(page, 'start', 'harbor')).toBe(harbor + 2);
  expect(await events(page, 'start', 'hearth')).toBe(3);
});

for (const skip of [false, true]) {
  test(`capture mate celebrates once after ${skip ? 'Skip' : 'completion'}`, async ({ page }, info) => {
    await observeAudio(page);
    await openGame(page, { pausedClock: true });
    await expect.poll(() => events(page, 'decode', 'victory_w')).toBe(1);
    await playSquares(page, ['e2','e4','e7','e5','f1','c4','b8','c6','d1','h5','g8','f6','h5','f7']);
    const ui = page.locator('#game-ui');
    const finale = page.locator('.game-finale');
    await expect(ui).toHaveAttribute('data-attack-state', 'preparing');
    await expect(finale).toHaveCount(0);
    expect(await events(page, 'start', 'victory_w')).toBe(0);
    if (skip) {
      if (info.project.use.hasTouch) {
        const box = await page.locator('#phaser-container canvas').boundingBox();
        await tapCanvas(page, { x: box.width / 2, y: box.height * .9 });
      } else {
        await page.keyboard.press('Escape');
      }
      await page.clock.runFor(32);
    } else {
      await activate(page.locator('#game-settings-btn'));
      const phases = new Set();
      for (let i = 0; i < 60; i++) {
        await page.clock.runFor(100);
        const phase = await ui.getAttribute('data-attack-state');
        if (phase === 'idle') break;
        phases.add(phase);
        await expect(finale).toHaveCount(0);
      }
      expect(phases.has('impact')).toBe(true);
      await expect(ui).toHaveAttribute('data-attack-state', 'idle');
      await expect(finale).toHaveCount(0);
      await activate(page.locator('#close-settings-btn'));
    }
    await expect(ui).toHaveAttribute('data-attack-state', 'idle');
    await expectCelebration(page, 'w');
    if (skip) {
      // A separate activation must be required to dismiss the celebration.
      await page.keyboard.press('Escape');
      await expectPortrait(page, 'Hairy Hooligans');
      expect(await events(page, 'stop', 'victory_w')).toBe(1);
      await page.keyboard.press('Escape');
      await page.clock.fastForward(6000);
      await expectPortrait(page, 'Hairy Hooligans');
    } else {
      await watchFinale(page, info, 'Hairy Hooligans');
    }
    await activate(finaleButton(page, 'Main Menu'));
    await expect(page.getByRole('button', { name: 'New Game' })).toBeVisible();
    await expect(finale).toHaveCount(0);
    expect(await events(page, 'start', 'victory_w')).toBe(1);
    expect(await events(page, 'start', 'mate')).toBe(1);
  });
}
