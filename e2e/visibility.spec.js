import { activate, expect, test } from './helpers.js';

// Native registrations include callbacks whose game emitter is already empty.
async function visibilityCount(cdp) {
  const { result } = await cdp.send('Runtime.evaluate', { expression: 'document' });
  try {
    const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId, depth: 0 });
    return listeners.filter(listener => listener.type === 'visibilitychange').length;
  } finally {
    await cdp.send('Runtime.releaseObject', { objectId: result.objectId });
  }
}

test('New Game, Restart and Menu keep visibility listeners bounded', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium', 'Document lifetime is shared across viewport sizes');
  test.setTimeout(240_000);
  const cdp = await page.context().newCDPSession(page);
  await page.goto('/');
  const menu = page.locator('#new-game-btn');
  await expect(menu).toBeVisible();
  // GameShell subscribes to audio in a passive effect after the menu mounts.
  await expect.poll(() => visibilityCount(cdp)).toBe(1);
  const baseline = await visibilityCount(cdp);
  const counts = [];
  for (let cycle = 1; cycle <= 20; cycle++) {
    await activate(menu);
    await expect(page.locator('#game-ui')).toHaveAttribute('data-game-ready', 'true', { timeout: 30_000 });
    const active = await visibilityCount(cdp);
    await activate(page.locator('#restart-btn'));
    const restarted = await visibilityCount(cdp);
    await activate(page.locator('#back-menu-btn'));
    await expect(menu).toBeVisible();
    // Phaser completes destruction on its next frame.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    counts.push({ cycle, active, restarted, menu: await visibilityCount(cdp) });
  }
  const body = JSON.stringify({ baseline, counts });
  console.log('R1 visibility counts', body);
  await testInfo.attach('visibility-counts', { contentType: 'application/json', body });
  expect(baseline).toBeGreaterThan(0);
  for (const { cycle, ...countsAtCycle } of counts) {
    expect(countsAtCycle, 'cycle ' + cycle).toEqual({ active: baseline + 1, restarted: baseline + 1, menu: baseline });
  }
});
