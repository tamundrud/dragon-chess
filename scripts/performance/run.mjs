import { chromium } from '@playwright/test';
import { Chess } from 'chess.js';
import { preview, version } from 'vite';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { installProbe } from './probe.mjs';
import { metrics, networkLog } from './metrics.mjs';

const profiles = { local: [0,0,0,1], mobile: [8,2,100,4], slower: [4,1,200,4] };
const cases = {
  start: ['e2e4', []],
  pawn: ['e2e4 d7d5 e4d5', ['pawn-hooligan','pawn-meathead']],
  oneEye: ['g1f3 e7e5 f3e5', ['knight-one_eye','fireworm-raider']],
  fireworm: ['a2a4 b7b5 a1a3 b5b4 a3b3 h7h6 b3b4', ['fireworm-ready','fireworm-raider']],
  drillerArena: ['a2a3 b8c6 d2d4 c6d4', ['knight-driller_dragon','knight-hooligan','fireworm-cove']],
};
// Optional additional openings keep the original five-case comparison unchanged.
if (process.env.EXTRA_CASES === '1') {
  for (const name of ['pawn','oneEye','fireworm']) {
    const [line, keys] = cases[name];
    cases[name+'Arena'] = [line, [...keys, 'fireworm-cove']];
  }
  cases.rook = ['g2g4 h7h5 g4g5 h8h6 g5h6', ['pawn-hooligan','batch4-common_or_garden-ready']];
  cases.rooksArena = ['a2a4 a7a5 a1a3 a8a6 a3b3 a6b6 b3b6', ['fireworm-ready','flamehuffer','fireworm-cove']];
}
const context = { viewport: { width:390, height:844 }, deviceScaleFactor:2, isMobile:true, hasTouch:true };
const out = resolve(process.argv[2] || 'test-results/phase8c');
const trials = Number(process.env.TRIALS || 5);
const selected = (env, options) => {
  const keys = env ? env.split(',') : Object.keys(options);
  if (!keys.every(k => Object.hasOwn(options,k))) throw Error('Unknown selection ' + env);
  return keys;
};
const scenarios = selected(process.env.CASES, cases);
const networks = selected(process.env.PROFILES, profiles);
if (!Number.isInteger(trials) || trials < 1) throw Error('Expected a positive TRIALS count');
const git = (...args) => execFileSync('git', args, {encoding:'utf8'}).trim();
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const entry = readFileSync('dist/index.html','utf8').match(/src="(\/assets\/index-[^"]+.js)"/)[1];
mkdirSync(out, {recursive:true});
const rows = resolve(out, 'attempts.jsonl');
writeFileSync(rows, '', {flag:'wx'});
const server = await preview({ preview: {host:'127.0.0.1', port:4198, strictPort:true} });
const browser = await chromium.launch({executablePath: process.env.CHROMIUM || '/usr/bin/chromium'});
const save = (name, data) => writeFileSync(resolve(out, name + '.json'), JSON.stringify(data));
const config = {
  sha:git('rev-parse','HEAD'), tree:git('rev-parse','HEAD:src'), public:git('rev-parse','HEAD:public'),
  vite:version, lock:digest('package-lock.json'), entry, bundle:digest('dist'+entry), browser:browser.version(), node:process.version,
  context, profiles, cases, networks, scenarios, trials, started:new Date().toISOString(),
  cache:'fresh context per cold attempt, normal HTTP caching, menu networkidle before throttling',
  script:Object.fromEntries(['run','metrics','probe'].map(k=>[k,digest('scripts/performance/'+k+'.mjs')])),
};
save('config', config);

async function play(page, cdp, requests, name, id, errors) {
  const [line,textures] = cases[name], moves = line.split(' ');
  const chess = new Chess();
  const row = { id, errors };
  let replay;
  requests.clear();
  await page.evaluate(installProbe, { textures, plies:moves.length });
  try {
    await page.tap('#new-game-btn');
    await page.waitForFunction(() => window.sample.ready, null, {timeout:120000});
    const box = await page.locator('#phaser-container canvas').boundingBox();
    const size = Math.floor(Math.min(box.width*.94,box.height*.94,640)/8);
    const tap = square => page.touchscreen.tap(box.x+box.width/2+size*(square.charCodeAt(0)-100.5),
      box.y+box.height/2+size*(4.5-Number(square[1])));
    replay = async () => {
      const last = chess.history({verbose:true}).at(-1);
      await page.tap('#undo-btn');
      await tap(last.from);
      await tap(last.to);
      await page.waitForFunction(() => document.querySelector('#game-ui').dataset.attackState === 'preparing');
      await page.touchscreen.tap(box.x+box.width/2, box.y+box.height*.9);
      await page.waitForFunction(() => document.querySelector('#game-ui').dataset.attackState === 'idle');
      return await page.evaluate(() => window.replayState());
    };
    for (const [i,move] of moves.entries()) {
      const expected = chess.move(move);
      await tap(expected.from);
      await tap(expected.to);
      await page.waitForFunction(n => window.sample.moves.length >= n, i+1);
      const actual = await page.evaluate(n => window.sample.moves[n].fen, i);
      if (actual !== chess.fen()) throw Error('Wrong position after '+move);
    }
    row.movesVerified = true;
    if (textures.length) await page.waitForFunction(() => window.sample.complete);
    await page.waitForFunction(() => performance.now() >= window.sample.ready+10000);
    row.heap = (await cdp.send('Runtime.getHeapUsage')).usedSize;
  } catch (e) { errors.push(e.message); }
  const m = await page.evaluate(() => ({ ...window.finishProbe(), until:performance.now() }));
  // Drain previously queued CDP events before taking the snapshot.
  await cdp.send('Runtime.getHeapUsage');
  const log = [...requests.values()];
  save(id, { m, log });
  Object.assign(row, metrics(m,log));
  if (m.probeError) errors.push(m.probeError);
  if (textures.length) {
    if (replay && row.complete && !errors.length) {
      try {
        const result = await replay();
        row.skipReplay = result.fen === chess.fen() && result.beforeImpact && result.state === 'preparing';
        if (!row.skipReplay) errors.push('Skip replay was not confirmed');
      } catch (error) { errors.push('Skip replay: ' + error.message); }
    }
    for (const key of ['visual','skip','both','attacking','impact','complete']) {
      if (row[key] == null) errors.push('Missing '+key);
    }
  }
  return row;
}

function record(row) {
  appendFileSync(rows, JSON.stringify(row)+'\n');
  console.log(row.id, row.ready, row.move, row.both, row.complete, row.errors);
}
async function attempt(profile, name, round) {
  const ctx = await browser.newContext(context);
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  page.setDefaultTimeout(120000);
  let errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const id = [profile,name,round].join('-');
  let currentId = id;
  try {
    await cdp.send('Network.enable');
    const requests = networkLog(cdp);
    if (name.endsWith('Arena')) await page.addInitScript(() =>
      localStorage.setItem('dragon_chess_settings_v1', JSON.stringify({attackPresentation:'arena'})));
    await page.goto('http://127.0.0.1:4198/', {waitUntil:'networkidle'});
    const [down,up,latency,rate] = profiles[profile];
    await cdp.send('Emulation.setCPUThrottlingRate',{rate});
    if (down) await cdp.send('Network.emulateNetworkConditions',{offline:false,latency,
      downloadThroughput:down*125000,uploadThroughput:up*125000});
    const row = await play(page,cdp,requests,name,id,errors);
    record({...row,profile,name,round,cold:true});
    if (name === 'start' && round === 1 && !errors.length) {
      for (let i=1;i<=2;i++) {
        currentId = id+'-warm'+i;
        errors = [];
        await page.tap('#back-menu-btn');
        await page.waitForTimeout(500);
        const warm = await play(page,cdp,requests,name,currentId,errors);
        record({...warm,profile,name,round,cold:false});
        if (errors.length) break;
      }
    }
  } catch (e) {
    record({id:currentId,profile,name,round,errors:[...errors,e.message],cold:currentId===id});
  } finally { await ctx.close(); }
}
try {
  for (let round=1;round<=trials;round++)
    for (const name of scenarios)
      for (const profile of networks) await attempt(profile,name,round);
} finally {
  await browser.close();
  await server.close();
}
