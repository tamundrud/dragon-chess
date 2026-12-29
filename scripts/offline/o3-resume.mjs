import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
import { serveProduction } from './o3-server.mjs';

// Keep the origin alive across complete browser closures. Interrupt only
// preparation requests so normal shell requests still work on each restart.
export async function resume(profile, options, attempts, releaseId) {
  const delivered = new Set();
  let step;
  const server = await serveProduction((url, res) => {
    if (!res.req.headers['x-dragon-download']) return;
    if (delivered.has(url)) step.repeated.push(url);
    if (delivered.size === step.target) return true;
    delivered.add(url);
  });
  try {
    assert.equal(server.inventory.releaseId, releaseId);
    const all = server.inventory.resources.length;
    for (const target of [12, 77, all]) {
      step = { target, repeated: [] };
      attempts.push(step);
      const context = await chromium.launchPersistentContext(profile, options);
      try {
        const page = context.pages()[0];
        await page.goto(server.origin);
        await page.getByRole('button', { name: 'Prepare offline', exact: true }).tap();
        const cache = 'dragon-chess-v1-' + releaseId;
        if (target === all) {
          await page.getByText('Ready offline', { exact: true }).waitFor();
        } else {
          await expect.poll(() => page.evaluate(async name =>
            (await (await caches.open(name)).keys()).length, cache), { timeout: 30_000 }).toBe(target);
        }
        const keys = await page.evaluate(async name =>
          (await (await caches.open(name)).keys()).map(r => new URL(r.url).pathname), cache);
        step.complete = keys.includes('/__complete');
        step.stored = delivered.size;
        assert.equal(step.complete, target === all);
        assert.equal(step.stored, target);
        assert.deepEqual(keys.filter(key => key !== '/__complete' && key !== '/__recovery').sort(), [...delivered].sort());
        assert.deepEqual(step.repeated, []);
      } finally { await context.close(); }
    }
  } finally { await server.close(); }
}
