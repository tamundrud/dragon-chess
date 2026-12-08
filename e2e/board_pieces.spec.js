import { test, expect, activate, openGame, tapSquare, expectTurn, captureScreenshot } from './helpers.js';

async function portraitColors(page, square) {
  const box = await page.locator('#phaser-container canvas').boundingBox();
  const side = Math.floor(Math.min(box.width * 0.94, box.height * 0.94, 640) / 8) * 8;
  const size = side / 8;
  const clip = {
    x: box.x + Math.floor((box.width - side) / 2) + (square.charCodeAt(0) - 97) * size,
    y: box.y + Math.floor((box.height - side) / 2) + (8 - Number(square[1])) * size,
    width: size,
    height: size,
  };
  const png = await page.screenshot({ clip, scale: 'css' });
  return page.evaluate(async data => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let portrait = 0;
    let fallback = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];
      if (r > 145 && g > 72 && b < 100 && r > g * 1.16 && g > b * 1.3) portrait++;
      if (r === 90 && g === 45 && b === 34) fallback++;
    }
    return { portrait, fallback };
  }, png.toString('base64'));
}

test('the opening board fits and a named portrait moves and returns with its piece', async ({ page }, info) => {
  const atlas = page.waitForResponse(response => response.url().endsWith('/art/board-pieces/pieces.webp'));
  await openGame(page);
  expect((await atlas).ok()).toBe(true);
  // One Eye's orange fur distinguishes this g1 knight from Windwalker and from the fallback.
  await expect.poll(async () => (await portraitColors(page, 'g1')).portrait).toBeGreaterThan(14);
  await tapSquare(page, 'e2');
  await captureScreenshot(page, info, 'illustrated-opening-selection');
  const viewport = page.viewportSize();
  for (const id of ['back-menu-btn', 'game-settings-btn', 'undo-btn', 'restart-btn']) {
    const box = await page.locator('#' + id).boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  await tapSquare(page, 'g1');
  await tapSquare(page, 'f3');
  await expectTurn(page, 'black');
  await expect.poll(async () => (await portraitColors(page, 'f3')).portrait).toBeGreaterThan(14);
  expect((await portraitColors(page, 'g1')).portrait).toBeLessThan(3);
  await activate(page.getByRole('button', { name: 'Undo', exact: true }));
  await expectTurn(page, 'white');
  await expect.poll(async () => (await portraitColors(page, 'g1')).portrait).toBeGreaterThan(14);
});

test('a failed portrait download displays a faction marker and keeps the board playable', async ({ page }, info) => {
  await page.route('**/art/board-pieces/pieces.webp', route => route.abort());
  await openGame(page);
  await expect.poll(async () => (await portraitColors(page, 'g1')).fallback).toBeGreaterThan(20);
  await tapSquare(page, 'e2');
  await captureScreenshot(page, info, 'board-portrait-fallback');
  await tapSquare(page, 'e4');
  await expectTurn(page, 'black');
});

test('the stacked layout keeps the right files reachable in a narrow landscape', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-landscape', 'This checks the short landscape layout boundary.');
  await page.setViewportSize({ width: 640, height: 500 });
  await openGame(page);
  await tapSquare(page, 'g1');
  await tapSquare(page, 'h3');
  await expectTurn(page, 'black');
});

test('landscape promotion can be cancelled and retried', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-landscape', 'This exercises the promotion dialog in the short layout.');
  await openGame(page);
  await activate(page.getByRole('button', { name: 'Settings', exact: true }));
  await activate(page.getByRole('button', { name: 'instant', exact: true }));
  await activate(page.getByRole('button', { name: 'Done', exact: true }));
  for (const square of ['a2', 'a4', 'h7', 'h5', 'a4', 'a5', 'h5', 'h4', 'a5', 'a6', 'h4', 'h3', 'a6', 'b7', 'h3', 'g2', 'b7', 'a8']) {
    await tapSquare(page, square);
  }
  const promotion = page.locator('#promotion-modal-overlay');
  await expect(promotion).toBeVisible();
  await activate(promotion.getByRole('button', { name: 'Cancel' }));
  await expectTurn(page, 'white');
  await tapSquare(page, 'b7');
  await tapSquare(page, 'a8');
  await activate(promotion.getByRole('button', { name: /knight/i }));
  await expect(promotion).toHaveCount(0);
  await expectTurn(page, 'black');
  await activate(page.getByRole('button', { name: 'Undo', exact: true }));
  await expectTurn(page, 'white');
});
