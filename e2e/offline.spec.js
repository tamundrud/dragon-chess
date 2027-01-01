import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { activate, tapSquare, expectTurn, captureScreenshot, expect, expectFits, test as base } from './helpers.js';
import { serveProduction } from '../scripts/offline/o3-server.mjs';

// Real origin, worker and Cache Storage. Page routing cannot reliably fault
// requests intercepted by a service worker. Keep one isolated origin per test.
const test = base.extend({
  site: async ({ page }, use) => {
    const requests = [];
    let intercept;
    const site = await serveProduction((url, res, body) => {
      requests.push(url);
      return intercept?.(url, res, body);
    });
    const cacheName = 'dragon-chess-v1-' + site.inventory.releaseId;
    const battle = site.inventory.resources.filter(r => r.category === 'battle').map(r => r.url);
    const keys = () => page.evaluate(async name => {
      const cache = await caches.open(name);
      return (await cache.keys()).map(key => new URL(key.url).pathname);
    }, cacheName);
    try {
      await use({ ...site, requests, cacheName, battle, keys, fault: fn => { intercept = fn; } });
    } finally {
      await site.close();
    }
  },
});

const button = (page, name) => page.getByRole('button', { name, exact: true });
const prepare = page => activate(button(page, 'Prepare offline'));
const ready = page => page.getByText(/Ready offline/);
const marker = '/__complete';
const fetchOutcome = (page, target) => page.evaluate(url =>
  fetch(url).then(() => 'served', () => 'rejected'), target);

async function rejectUpdate(page, site) {
  site.fault((url, res, body) => {
    if (url !== '/sw.js') return;
    res.end(body.toString().replace(site.inventory.releaseId, 'a'.repeat(64)));
    return true;
  });
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    registration.onupdatefound = () => {
      const candidate = registration.installing;
      candidate.onstatechange = () => { window.candidateState = candidate.state; };
    };
    await registration.update();
  });
  await expect.poll(() => page.evaluate(() => window.candidateState)).toBe('redundant');
}

test('prepare in this browser, then launch without rehashing game files', async ({ page, site }, info) => {
  // Covers preparation, an offline reload, two captures and a full checkmate.
  test.setTimeout(300_000);
  await page.addInitScript(() => {
    navigator.storage.persist = async () => false;
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    window.hashSizes = [];
    crypto.subtle.digest = (algorithm, data) => {
      window.hashSizes.push(data.byteLength);
      return digest(algorithm, data);
    };
  });
  await page.goto(site.origin);
  await expect(button(page, 'Prepare offline')).toBeEnabled();
  expect(await page.evaluate(async () => !!await navigator.serviceWorker.getRegistration())).toBe(false);
  await prepare(page);
  await expect(ready(page)).toBeVisible({ timeout: 30000 });
  await expect(page.getByText(/Storage may be cleared/)).toBeVisible();
  await expectFits(page);
  await captureScreenshot(page, info, 'offline-ready');
  expect(await site.keys()).toEqual(expect.arrayContaining([marker, ...site.inventory.resources.map(r => r.url)]));
  expect(await page.evaluate(() => window.hashSizes.length)).toBeGreaterThanOrEqual(site.inventory.resources.length);
  await page.context().setOffline(true);
  await page.reload();
  await expect(ready(page)).toBeVisible();
  expect(await page.evaluate(() => window.hashSizes.length)).toBeLessThan(3);

  // Exercise a cold optional defender request after a fully offline relaunch.
  if (info.project.name === 'chromium') {
    const fanfare = page.waitForResponse('**/assets/audio/victory_b.mp3');
    await activate(button(page, 'New Game'));
    const ui = page.locator('#game-ui');
    await expect(ui).toHaveAttribute('data-game-ready', 'true', { timeout: 30000 });
    const track = await fanfare;
    expect(track.fromServiceWorker()).toBe(true);
    expect(track.ok()).toBe(true);
    for (const move of ['e2e4','h7h6','d1h5','b7b6','h5h6','c7c6']) {
      await tapSquare(page, move.slice(0,2));
      await tapSquare(page, move.slice(2));
      await expect(ui).toHaveAttribute('data-attack-state', 'idle', { timeout: 15000 });
    }
    const image = page.waitForResponse('**/art/batch4/common_or_garden-ready.webp');
    await tapSquare(page, 'h6');
    await tapSquare(page, 'h8');
    const response = await image;
    expect(response.fromServiceWorker()).toBe(true);
    expect(response.ok()).toBe(true);
    await expect(ui).toHaveAttribute('data-attack-state', 'attacking');
    await captureScreenshot(page, info, 'offline-garden');
    await expect(ui).toHaveAttribute('data-attack-state', 'idle', { timeout: 15000 });
    await expectTurn(page, 'black');

    await activate(page.locator('#restart-btn'));
    await expectTurn(page, 'white');
    const sheet = page.waitForResponse('**/art/finale/b.webp');
    for (const square of ['f2', 'f3', 'e7', 'e5', 'g2', 'g4', 'd8', 'h4']) {
      await tapSquare(page, square);
    }
    const painting = await sheet;
    expect(painting.fromServiceWorker()).toBe(true);
    expect(painting.ok()).toBe(true);
    const finale = page.getByRole('dialog');
    await expect(finale).toHaveAttribute('data-ready', 'true');
    await expect(finale.getByRole('status')).toHaveText('Meatheads win by checkmate');
    await expect(finale.getByRole('button', { name: 'Play Again' })).toBeVisible({ timeout: 15000 });
    await captureScreenshot(page, info, 'offline-victory');
    await activate(button(page, 'Main Menu'));
    await expect(ready(page)).toBeVisible();
  }
});

test.describe('installation failures', () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'chromium', 'Same storage and worker implementation across viewports');
  });

  test('cancel and interrupt at two barriers, then resume only unfinished files', async ({ page, site }) => {
    await page.goto(site.origin);
    const delivered = new Set();
    let limit;
    let previous = [];
    let held = 0;
    site.fault((url, res) => {
      if (!site.battle.includes(url)) return;
      if (delivered.size < limit) {
        delivered.add(url);
        return;
      }
      held++;
      res.on('close', () => held--);
      return true; // No racing the network. Only cancellation or closing can release these requests.
    });
    for (limit of [5, 35]) {
      await prepare(page);
      await expect.poll(() => held).toBe(4);
      const keys = await site.keys();
      expect(keys).not.toContain(marker);
      expect(keys).not.toContain('/__recovery');
      expect(keys.filter(url => site.battle.includes(url))).toHaveLength(limit);
      const bytes = site.inventory.resources.filter(r => keys.includes(r.url)).reduce((n, r) => n + r.bytes, 0);
      await expect(page.locator('progress')).toHaveJSProperty('value', bytes);
      if (limit === 5) {
        await activate(button(page, 'Cancel'));
        await expect(button(page, 'Prepare offline')).toBeEnabled();
      } else {
        await page.reload();
      }
      await expect.poll(() => held).toBe(0);
      expect(site.requests.filter(url => previous.includes(url))).toEqual([]);
      site.requests.length = 0;
      previous = [...delivered];
    }
    site.fault(null);
    await prepare(page);
    await expect(ready(page)).toBeVisible({ timeout: 30000 });
    expect(site.requests.filter(url => delivered.has(url))).toEqual([]);
  });

  test('reject invalid downloads and quota failures, then recover', async ({ page, site }) => {
    await page.goto(site.origin);
    await page.evaluate(() => {
      navigator.storage.estimate = async () => ({ quota: 1000, usage: 990 });
    });
    await prepare(page);
    await expect(page.getByText(/Not enough space/)).toBeVisible();
    expect(site.requests.filter(url => site.battle.includes(url))).toEqual([]);
    await page.evaluate(() => { delete navigator.storage.estimate; });
    const target = site.battle[0];
    for (const [name, fail] of Object.entries({
      missing: res => res.writeHead(404).end(),
      partial: (res, body) => res.writeHead(206).end(body),
      redirected: res => res.writeHead(302, { Location: '/' }).end(),
      truncated: (res, body) => res.end(body.subarray(0, -1)),
      corrupt: (res, body) => res.end(Buffer.alloc(body.length)),
      network: res => res.destroy(),
    })) {
      await test.step(name, async () => {
        site.fault((url, res, body) => {
          if (url !== target) return;
          fail(res, body);
          return true;
        });
        site.requests.length = 0;
        await prepare(page);
        await expect(page.getByText(/Preparation failed/)).toBeVisible();
        expect(site.requests).toContain(target);
        expect(await site.keys()).not.toContain(target);
        expect(await site.keys()).not.toContain(marker);
      });
    }
    site.fault(null);
    await page.evaluate(() => {
      const put = Cache.prototype.put;
      Cache.prototype.put = function () {
        Cache.prototype.put = put;
        return Promise.reject(new DOMException('Disk full', 'QuotaExceededError'));
      };
    });
    await prepare(page);
    await expect(page.getByText(/Not enough space/)).toBeVisible();
    expect(await site.keys()).not.toContain(marker);
    await prepare(page);
    await expect(ready(page)).toBeVisible({ timeout: 30000 });
  });

  test('reject tampered writes and repair only damaged or missing files', async ({ page, site }) => {
    await page.goto(site.origin);
    const [bad, lost, mime] = site.battle;
    await page.evaluate(target => {
      const put = Cache.prototype.put;
      Cache.prototype.put = function (key, response) {
        if (new URL(key.url ?? key, location.href).pathname === target) {
          Cache.prototype.put = put;
          // Same headers and size. A metadata or membership check alone would pass.
          return response.arrayBuffer().then(data => {
            new Uint8Array(data)[0] ^= 1;
            return put.call(this, key, new Response(data, response));
          });
        }
        return put.call(this, key, response);
      };
    }, bad);
    await prepare(page);
    await expect(page.getByText(/Preparation failed/)).toBeVisible({ timeout: 30000 });
    expect(await site.keys()).not.toContain(marker);
    await prepare(page);
    await expect(ready(page)).toBeVisible({ timeout: 30000 });

    await page.evaluate(async ({ name, bad, mime }) => {
      const cache = await caches.open(name);
      const response = await cache.match(bad);
      const data = await response.arrayBuffer();
      new Uint8Array(data)[0] ^= 1;
      await cache.put(bad, new Response(data, response));
      const wrongType = await cache.match(mime);
      const headers = new Headers(wrongType.headers);
      headers.set('Content-Type', 'text/plain');
      await cache.put(mime, new Response(await wrongType.arrayBuffer(), { headers }));
    }, { name: site.cacheName, bad, mime });
    // Even same-size corruption must stay quarantined after cancellation.
    site.fault((url, res, body) => {
      if (![bad, mime].includes(url)) return;
      if (!res.req.headers['x-dragon-download']) res.end(Buffer.alloc(body.length));
      return true;
    });
    site.requests.length = 0;
    await activate(button(page, 'Verify and repair'));
    await expect.poll(() => site.requests.filter(url => site.battle.includes(url)).sort(),
      { timeout: 30000 }).toEqual([bad, mime].sort());
    await activate(button(page, 'Cancel'));
    await expect(page.getByText('Cancelled')).toBeVisible();
    expect(await site.keys()).not.toContain(marker);
    expect(await fetchOutcome(page, bad)).toBe('rejected');
    await rejectUpdate(page, site);
    site.fault(null);
    await page.evaluate(() => {
      navigator.storage.estimate = async () => ({ quota: 1000, usage: 990 });
    });
    await prepare(page);
    await expect(page.getByText(/Not enough space/)).toBeVisible({ timeout: 30000 });
    await page.context().setOffline(true);
    await page.reload();
    await expect(page.getByText('Incomplete')).toBeVisible();
    await page.context().setOffline(false);
    site.requests.length = 0;
    await prepare(page);
    await expect(ready(page)).toBeVisible({ timeout: 30000 });
    expect(site.requests.filter(url => site.battle.includes(url)).sort()).toEqual([bad, mime].sort());

    await page.evaluate(async ({ name, lost }) => (await caches.open(name)).delete(lost),
      { name: site.cacheName, lost });
    await page.reload();
    await expect(page.getByText(/Incomplete/)).toBeVisible();
    await expect(ready(page)).toHaveCount(0);
    // A newer origin must not mix bytes into this marked release after eviction.
    site.fault((url, res, body) => {
      if (url !== lost) return;
      res.end(Buffer.alloc(body.length));
      return true;
    });
    site.requests.length = 0;
    expect(await fetchOutcome(page, lost)).toBe('rejected');
    expect(site.requests).toContain(lost);
    site.fault(null);
    expect(await page.evaluate(async url => (await fetch(url)).ok, lost)).toBe(true);
    site.requests.length = 0;
    await prepare(page);
    await expect(ready(page)).toBeVisible({ timeout: 30000 });
    expect(site.requests.filter(url => site.battle.includes(url))).toEqual([lost]);
  });

  test('quota failure preserves recovery even if one release record was evicted', async ({ page, site }) => {
    await page.goto(site.origin);
    await prepare(page);
    await expect(ready(page)).toBeVisible({ timeout: 30000 });
    const [lost] = site.battle;
    // Lose the recovery record too. Quota failure must preserve the last pin.
    await page.evaluate(async ({ name, lost }) => {
      const cache = await caches.open(name);
      await cache.delete('/__recovery');
      await cache.delete(lost);
      navigator.storage.estimate = async () => ({ quota: 1, usage: 1 });
    }, { name: site.cacheName, lost });
    await activate(button(page, 'Verify and repair'));
    await expect(page.getByText(/Not enough space/)).toBeVisible({ timeout: 30000 });
    await page.context().setOffline(true);
    await page.reload();
    await expect(page.getByText(/Incomplete/)).toBeVisible();
    await expect(ready(page)).toHaveCount(0);
    await page.context().setOffline(false);
    site.requests.length = 0;
    await prepare(page);
    await expect(ready(page)).toBeVisible({ timeout: 30000 });
    expect(site.requests.filter(url => site.battle.includes(url))).toEqual([lost]);
  });

  test('one writer across tabs, with no changes to other caches', async ({ page, site, context }) => {
    const other = await context.newPage();
    const errors = [];
    other.on('pageerror', error => errors.push(error.message));
    await page.goto(site.origin);
    await page.evaluate(async () => {
      for (const name of ['dragon-chess-v1-old', 'unrelated']) {
        await (await caches.open(name)).put('/__complete', new Response('untouched'));
      }
    });
    const barrier = Promise.withResolvers();
    site.fault((url, res, body) => {
      if (url !== site.battle[0]) return;
      barrier.promise.then(() => res.end(body));
      return true;
    });
    await prepare(page);
    await expect.poll(() => site.requests.includes(site.battle[0])).toBe(true);
    await other.goto(site.origin);
    await prepare(other);
    await expect(other.getByText(/Another tab/)).toBeVisible();
    expect(await site.keys()).not.toContain(marker);
    barrier.resolve();
    await expect(ready(page)).toBeVisible({ timeout: 30000 });
    await other.reload();
    await expect(ready(other)).toBeVisible();
    expect(site.requests.filter(url => site.battle.includes(url)).sort()).toEqual([...site.battle].sort());
    expect(await page.evaluate(async () => Promise.all(['dragon-chess-v1-old', 'unrelated'].map(async name =>
      (await (await caches.open(name)).match('/__complete'))?.text())))).toEqual(['untouched', 'untouched']);
    expect(errors).toEqual([]);
  });

  test('a different worker cannot take over a complete release', async ({ page, site }) => {
    await page.goto(site.origin);
    await prepare(page);
    await expect(ready(page)).toBeVisible({ timeout: 30000 });
    await rejectUpdate(page, site);
    await page.context().setOffline(true);
    await page.reload();
    await expect(ready(page)).toBeVisible();
    // A stale marker is never enough, even with all matching resources present.
    await page.evaluate(async name => {
      await (await caches.open(name)).put('/__complete', new Response('old release'));
    }, site.cacheName);
    await page.context().setOffline(false);
    site.fault(null);
    await page.reload();
    await expect(button(page, 'Prepare offline')).toBeEnabled();
    await expect(ready(page)).toHaveCount(0);
  });

  test('blocked worker storage allows online navigation but still checks game assets', async ({ page, site }) => {
    await page.goto(site.origin);
    await page.evaluate(async () => {
      await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
    });
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await page.context().serviceWorkers()[0].evaluate(() => {
      self.caches.open = async () => { throw new DOMException('Blocked', 'SecurityError'); };
    });
    site.fault((url, res, body) => {
      if (url === '/index.html') res.end(body.toString() + '<!-- changed -->');
      else if (url === site.battle[0]) res.end(Buffer.alloc(body.length));
      else return;
      return true;
    });
    expect(await fetchOutcome(page, site.battle[0])).toBe('rejected');
    expect(await (await page.reload()).text()).toContain('<!-- changed -->');
    await expect(button(page, 'New Game')).toBeEnabled();
    await expect(ready(page)).toHaveCount(0);
  });

  for (const key of ['caches', 'serviceWorker']) {
    test('blocked ' + key + ' leaves the menu usable', async ({ page, site }) => {
      await page.addInitScript(key => {
        Object.defineProperty(key === 'caches' ? window : navigator, key, {
          get() { throw new DOMException('Blocked', 'SecurityError'); },
        });
      }, key);
      await page.goto(site.origin);
      await expect(page.getByText(/Offline unavailable/)).toBeVisible();
      await expect(ready(page)).toHaveCount(0);
      await expect(button(page, 'New Game')).toBeEnabled();
    });
  }
});

test('interrupted repair keeps the shell and isolates the release across Chromium restarts', async ({ launchOptions }, info) => {
  test.skip(info.project.name !== 'chromium');
  const profile = await mkdtemp(join(tmpdir(), 'dragon-repair-'));
  const downloads = [];
  let damaged;
  const site = await serveProduction((url, res, body) => {
    if (res.req.headers['x-dragon-download']) {
      downloads.push(url);
      return url === damaged;
    }
    if (url === damaged) {
      res.end(Buffer.alloc(body.length));
      return true;
    }
  });
  let context;
  try {
    context = await chromium.launchPersistentContext(profile, launchOptions);
    const page = context.pages()[0];
    await page.goto(site.origin);
    await prepare(page);
    await expect(ready(page)).toBeVisible({ timeout: 30000 });
    const cache = 'dragon-chess-v1-' + site.inventory.releaseId;
    const target = site.inventory.resources.find(r => r.category === 'battle').url;
    damaged = target;
    expect(await page.evaluate(async ([name, url]) => (await caches.open(name)).delete(url),
      [cache, damaged])).toBe(true);
    downloads.length = 0;
    await button(page, 'Verify and repair').click();
    await expect.poll(() => downloads, { timeout: 30000 }).toEqual([damaged]);
    expect.soft(await fetchOutcome(page, damaged)).toBe('rejected');
    await context.close();
    await site.close();

    context = await chromium.launchPersistentContext(profile, { ...launchOptions, offline: true });
    const recovery = context.pages()[0];
    expect((await recovery.goto(site.origin)).fromServiceWorker()).toBe(true);
    await expect(recovery.getByText('Incomplete')).toBeVisible();
    await expect(ready(recovery)).toHaveCount(0);
    await expect(button(recovery, 'Prepare offline')).toBeEnabled();

    downloads.length = 0;
    damaged = undefined;
    await site.restart();
    await context.setOffline(false);
    await prepare(recovery);
    await expect(ready(recovery)).toBeVisible({ timeout: 30000 });
    expect(downloads).toEqual([target]);
  } finally {
    await context?.close();
    await site.close();
    await rm(profile, { recursive: true, force: true });
  }
});
