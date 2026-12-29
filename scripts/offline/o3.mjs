// Run after npm run build. Supply a fresh JSON path for every attempt.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { serveProduction } from './o3-server.mjs';
import { resume } from './o3-resume.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { Chess } from 'chess.js';
import { installProbe } from '../performance/probe.mjs';
import { observe } from './observe.mjs';
import { hash } from './fixture.mjs';

// Same openings and exact submitted-frame requirements as the pinned O1 harness.
const cases = {
  pawn:['e4 d5 exd5','pawn-hooligan','pawn-meathead'],
  rook:['g4 h5 g5 Rh6 gxh6','pawn-hooligan','batch4-common_or_garden-ready'],
  oneEye:['Nf3 e5 Nxe5','knight-one_eye','fireworm-raider'],
  wind:['Nc3 d5 Nxd5','knight-windwalker','fireworm-raider'],
  drillerArena:['a3 Nc6 d4 Nxd4','knight-driller_dragon','knight-hooligan','fireworm-cove'],
  piffle:['a3 Nf6 e4 Nxe4','knight-poisonous_piffleworm','knight-hooligan'],
  fireworm:['a4 b5 Ra3 b4 Rb3 h6 Rxb4','fireworm-ready','fireworm-raider'],
  rooksArena:['a4 a5 Ra3 Ra6 Rb3 Rb6 Rxb6','fireworm-ready','flamehuffer','fireworm-cove'],
};

const server = await serveProduction();
const { resources, releaseId, totalBytes } = server.inventory;
const options = {
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: process.env.CANVAS === '1' ? ['--disable-webgl'] : [],
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
};
const output = process.argv[2];
const report = {
  started: new Date(), releaseId, totalBytes, options, node: process.version,
  workerSha256: hash('dist/sw.js'), errors: [], captures: [],
};
const record = flag => writeFileSync(output, JSON.stringify(report, (_, value) =>
  typeof value === 'number' ? Math.round(value * 100) / 100 : value, 2) + '\n', { flag });
record('wx');
const profile = mkdtempSync(join(tmpdir(), 'dragon-o3-'));
const launch = () => chromium.launchPersistentContext(profile, options);
const ready = page => page.getByText('Ready offline', { exact: true }).waitFor({ timeout: 60_000 });

async function prepare() {
  const { origin } = server;
  let context;
  try {
    context = await launch();
    const page = context.pages()[0];
    page.on('pageerror', e => report.errors.push(e.message));
    await page.goto(origin);
    const cdp = await context.newCDPSession(page);
    const storage = () => cdp.send('Storage.getUsageAndQuota', { origin });
    report.before = await storage();
    const button = page.getByRole('button', { name: 'Prepare offline', exact: true });
    await button.waitFor();
    const start = performance.now();
    await button.tap();
    await ready(page);
    report.installMs = performance.now() - start;
    report.after = await storage();
    await page.tap('#open-settings-btn');
    await page.fill('#volume-slider', '0.6');
    assert.equal(await page.inputValue('#volume-slider'), '0.6');
    await page.tap('#save-settings-btn');
  } finally {
    try { await context?.close(); }
    finally { await server.close(); }
  }
  await assert.rejects(fetch(origin), e => e.cause?.code === 'ECONNREFUSED');
  report.serverRefused = true;
  record();
  return origin;
}

async function capture(page, name, skip) {
  const [line, ...textures] = cases[name];
  const moves = line.split(' ');
  const plies = moves.length;
  const presentation = name.endsWith('Arena') ? 'arena' : 'board';
  const row = { name, line, presentation, skip, textures };
  report.captures.push(row);
  await page.tap('#open-settings-btn');
  row.persistedVolume = await page.inputValue('#volume-slider');
  assert.equal(row.persistedVolume, '0.6');
  await page.selectOption('#attack-presentation', presentation);
  await page.tap('#save-settings-btn');
  await page.evaluate(installProbe, { textures, plies });
  await page.tap('#new-game-btn');
  await page.waitForSelector('#game-ui[data-game-ready="true"]', { state: 'attached' });
  await page.evaluate(observe, { mode: 'full', policy: 'A', plies });
  const box = await page.locator('#phaser-container canvas').boundingBox();
  const size = Math.floor(Math.min(box.width * .94, box.height * .94, 640) / 8);
  const tap = square => page.touchscreen.tap(box.x + box.width / 2 + size * (square.charCodeAt(0) - 100.5),
    box.y + box.height / 2 + size * (4.5 - Number(square[1])));
  const chess = new Chess();
  const positions = [];
  for (const move of moves) {
    const { from, to } = chess.move(move);
    await tap(from);
    await tap(to);
    if (skip && move === moves.at(-1)) {
      await page.waitForFunction(() => window.sample.both && window.sample.skip);
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * .9);
    }
    await page.waitForFunction(fen => window.position() === fen, chess.fen());
    positions.push(chess.fen());
  }
  // The O1 probe recognizes exactly two board touches per ply. On the
  // extra Skip touch check the final banner and idle transition directly.
  if (skip) {
    await page.waitForSelector('#game-ui[data-attack-state="idle"]', { state: 'attached' });
    assert.equal(await page.textContent('#game-status-banner .chess-faction-turn'), 'Black to move');
    assert.equal(await page.evaluate(() => window.position()), chess.fen());
  } else {
    await page.waitForFunction(() => window.sample.complete);
  }
  const { sample: m, detail: d } = await page.evaluate(() => ({ sample, detail }));
  Object.assign(row, {
    renderer: d.renderer, boardReadyMs: m.ready - m.start, firstMoveMs: m.moves[0].at - m.start,
    tapToBothMs: m.both - m.tap, tapToSkipMs: m.skip - m.tap, tapToIdleMs: skip ? undefined : m.complete - m.tap,
    initialTextureBytes: m.initial.rgbaBytes, finalTextureBytes: m.final?.rgbaBytes,
    heapUsed: (await (await page.context().newCDPSession(page)).send('Runtime.getHeapUsage')).usedSize,
    submitted: m.seen, finalFen: await page.evaluate(() => window.position()),
  });
  assert(!m.probeError && m.both && m.skip && d.available && d.unlock && d.boardUnlock);
  assert(skip ? !d.finish && !d.impact : d.finish && d.impact);
  assert.equal(d.commits.length, plies);
  assert(d.commits.every(([, ok]) => ok));
  assert.deepEqual(m.moves.map(move => move.fen), skip ? positions.slice(0, -1) : positions);
  if (skip) {
    await page.tap('#restart-btn');
    await page.waitForFunction(fen => window.position() === fen, new Chess().fen());
    await page.tap('#back-menu-btn');
    await page.locator('#new-game-btn').waitFor();
    await ready(page);
    report.restartAndMenu = true;
  }
  console.log(name, skip ? 'skipped' : 'played', row.tapToBothMs, row.tapToIdleMs);
  record();
}

// Run only after measuring cold launch and real gameplay.
async function audit(files) {
  const audio = new OfflineAudioContext(1, 1, 44100);
  const durations = {};
  let verifiedBytes = 0;
  for (const { url, bytes, sha256 } of files) {
    const response = await fetch(url);
    const data = await response.arrayBuffer();
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data)).toHex();
    if (response.status !== 200 || data.byteLength !== bytes || digest !== sha256) throw Error(url);
    verifiedBytes += data.byteLength;
    if (url.endsWith('.mp3')) durations[url] = (await audio.decodeAudioData(data)).duration;
  }
  return { durations, verifiedBytes };
}

async function play(origin) {
  const context = await launch();
  try {
    await context.setOffline(true);
    report.browser = context.browser().version();
    report.localResponses = 0;
    context.on('requestfailed', r => report.errors.push([r.url(), r.failure()?.errorText]));
    context.on('request', r => {
      if (r.serviceWorker()) report.errors.push(['worker requested network', r.url()]);
    });
    context.on('response', r => {
      if (/^(blob|data):/.test(r.url())) return;
      if (!r.ok() || !r.fromServiceWorker()) report.errors.push([r.url(), r.status()]);
      else report.localResponses++;
    });
    for (const [index, name] of [...Object.keys(cases), 'pawn'].entries()) {
      const page = await context.newPage();
      await page.bringToFront();
      page.on('pageerror', e => report.errors.push(e.message));
      await page.goto(origin);
      await page.locator('#new-game-btn').waitFor();
      if (index === 0) report.offlineMenuMs = await page.evaluate(() => performance.now());
      await ready(page);
      if (index === 0) report.offlineReadyMs = await page.evaluate(() => performance.now());
      assert(await page.evaluate(() => !navigator.onLine && !!navigator.serviceWorker.controller));
      const focus = await page.evaluate(() => ({
        visible: document.visibilityState, focus: document.hasFocus(),
      }));
      console.log(name, focus);
      assert.deepEqual(focus, { visible: 'visible', focus: true });
      const skip = index === Object.keys(cases).length;
      try {
        await capture(page, name, skip);
      } catch (error) {
        report.failedSample = await page.evaluate(() => ({ sample: window.sample, renderer: window.detail?.renderer, frames: window.detail?.frames.slice(0, 10) })).catch(() => null);
        throw error;
      }
      if (skip) {
        assert.deepEqual(await page.evaluate(async () => (await fetch('/inventory.json')).json()), server.inventory);
        report.audit = await page.evaluate(audit, resources);
        assert.equal(report.audit.verifiedBytes, totalBytes);
        assert.equal(Object.keys(report.audit.durations).length, 36);
        assert(Object.values(report.audit.durations).every(n => n > 0));
      }
      await page.close();
    }
  } finally { await context.close(); }
  assert.deepEqual(report.errors, []);
}

try {
  await play(await prepare());
  report.resume = [];
  await resume(join(profile, 'separate-resume-profile'), options, report.resume, releaseId);
  report.passed = true;
} catch (e) {
  report.failure = e.stack;
  throw e;
} finally {
  record();
  rmSync(profile, { recursive: true, force: true });
}
