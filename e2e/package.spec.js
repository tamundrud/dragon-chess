import { test, expect } from './helpers.js';

test('production serves standalone metadata and decodable icons without the proof', async ({ page }) => {
  await page.goto('/?preview=fireworm');
  await expect(page.getByRole('button', { name: 'New Game' })).toBeVisible();
  await expect(page.locator('.fireworm-proof')).toHaveCount(0);
  await expect(page.locator('a[href*=preview]')).toHaveCount(0);
  const result = await page.evaluate(async () => {
    const link = rel => document.querySelector(`link[rel="${rel}"]`).href;
    const response = await fetch(link('manifest'));
    const manifest = await response.json();
    const icons = [...manifest.icons, { src: link('apple-touch-icon'), purpose: 'apple' }];
    const sizes = await Promise.all(icons.map(async ({ src, purpose }) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return [purpose, image.naturalWidth, image.naturalHeight];
    }));
    const inventory = await (await fetch('/inventory.json')).json();
    return {
      display: manifest.display, sizes, count: inventory.resources.length,
      theme: document.querySelector('meta[name="theme-color"]').content,
    };
  });
  expect(result).toEqual({
    display: 'standalone', count: 102, theme: '#15303b',
    sizes: [['any',192,192], ['any',512,512], ['maskable',512,512], ['apple',180,180]],
  });
});

test('every production image and sound decodes', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium', 'Shared production bytes across viewports');
  await page.goto('/');
  const counts = await page.evaluate(async () => {
    const { resources } = await (await fetch('/inventory.json')).json();
    const audio = new OfflineAudioContext(1, 1, 44100);
    let images = 0, sounds = 0;
    for (const { url, category } of resources) {
      if (category === 'audio') {
        const buffer = await audio.decodeAudioData(await (await fetch(url)).arrayBuffer());
        if (!buffer.duration) throw new Error(url);
        sounds++;
      } else if (/\.(webp|png)$/.test(url)) {
        const bitmap = await createImageBitmap(await (await fetch(url)).blob());
        if (category === 'board' && (bitmap.width !== 720 || bitmap.height !== 360)) throw new Error(url);
        bitmap.close();
        images++;
      }
    }
    return { images, sounds };
  });
  expect(counts).toEqual({ images: 61, sounds: 36 });
});
