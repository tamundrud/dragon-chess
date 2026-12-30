import { activate, captureScreenshot, expect, expectTurn, openGame, tapSquare, test } from './helpers.js';

test.describe.configure({ timeout: 240_000 });

async function playSquares(page, squares) {
  for (const square of squares) {
    await tapSquare(page, square);
    await page.clock.runFor(32);
  }
}

async function observeAudio(page) {
  await page.addInitScript(() => {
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
        original.apply(this, args);
        const name = decoded.get(this.buffer);
        if (name) window.audioEvents.push([action, name]);
      };
    }
  });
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
  await observeAudio(page);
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

test('checkmate supersedes check and Restart cancels the victory voice', async ({ page }, info) => {
  await observeAudio(page);
  await openGame(page, { pausedClock: true });
  await expect.poll(() => events(page, 'decode', 'victory')).toBe(1);
  await playSquares(page, ['f2', 'f3', 'e7', 'e5', 'g2', 'g4', 'd8', 'h4']);
  await expect(page.getByRole('status')).toHaveText('Meatheads win by checkmate');
  await expect(page.locator('.game-finale[data-side=b]')).toContainText('Meatheads win!');
  await captureScreenshot(page, info, 'meatheads');
  expect(await events(page, 'start', 'check')).toBe(0);
  expect(await events(page, 'start', 'mate')).toBe(1);
  expect(await events(page, 'start', 'victory')).toBe(1);
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
  await activate(page.getByRole('button', { name: 'Restart' }));
  await expectTurn(page, 'white');
  expect(await events(page, 'stop', 'victory')).toBe(1);
  await expect(page.locator('.game-finale')).toHaveCount(0);
});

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
    await expect.poll(() => events(page, 'decode', 'victory')).toBe(1);
    await playSquares(page, ['e2','e4','e7','e5','f1','c4','b8','c6','d1','h5','g8','f6','h5','f7']);
    const ui = page.locator('#game-ui');
    const finale = page.locator('.game-finale');
    await expect(ui).toHaveAttribute('data-attack-state', 'preparing');
    await expect(finale).toHaveCount(0);
    expect(await events(page, 'start', 'victory')).toBe(0);
    if (skip) {
      await page.keyboard.press('Escape');
      await page.clock.runFor(32);
    } else {
      const phases = new Set();
      for (let i = 0; i < 60; i++) {
        await page.clock.runFor(100);
        const phase = await ui.getAttribute('data-attack-state');
        if (phase === 'idle') break;
        phases.add(phase);
        await expect(finale).toHaveCount(0);
      }
      expect(phases.has('impact')).toBe(true);
    }
    await expect(ui).toHaveAttribute('data-attack-state', 'idle');
    await expect(finale).toContainText('Hairy Hooligans win!');
    await expect(page.getByRole('status')).toHaveText('Hairy Hooligans win by checkmate');
    await finale.evaluate(el => el.getAnimations({ subtree: true }).forEach(a => {
      a.pause();
      a.currentTime = 1150;
    }));
    await captureScreenshot(page, info, 'hooligans');
    await page.clock.fastForward(3700);
    await expect(finale).toHaveCount(0);
    expect(await events(page, 'start', 'victory')).toBe(1);
    expect(await events(page, 'start', 'mate')).toBe(1);
  });
}
