// Audit a saved run without launching a browser. Failed attempts remain in the denominator.
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { revision } from './fixture.mjs';

const root = process.argv[2];
const read = name => readFileSync(root+'/'+name, 'utf8').trim();
const rows = name => read(name+'.jsonl').split('\n').map(line => JSON.parse(line));
const config = JSON.parse(read('config.json'));
const setup = JSON.parse(read('setup.json'));
// Archived runs share a single byte-identical inventory.
const inventory = JSON.parse(read(existsSync(root+'/inventory.json') ? 'inventory.json' : '../inventory.json'));
const attempts = rows('rows');
const id = r => [r.i,r.name,r.condition].join('/');
const expected = new Set();
for (let i=0; i<config.trials; i++) {
  for (const name of config.names.split(',')) {
    for (const condition of config.conditions.split(',')) expected.add(id({i,name,condition}));
  }
}
assert(!existsSync(root+'/failure.json'));
assert.deepEqual(setup.errors ?? [], []);
assert(setup.refused && setup.menu && setup.audit.verified === 97);
assert.equal(inventory.revision, revision);
const pairs = inventory.files.map(f => [f.url,f.sha256]).sort();
assert.equal(createHash('sha256').update(JSON.stringify(pairs)).digest('hex'),
  '9b9ee081e53e4b04ffc9e333b914047c40e0b1b89aebb92bc74a7bc6d9288f24');
const urls = inventory.files.map(f=>f.url);
assert.deepEqual(setup.audit.decoded.map(([url])=>url).sort(),urls.filter(u=>u.endsWith('.mp3')).sort());
assert.deepEqual(Object.keys(setup.audit.images).sort(),urls.filter(u=>/\.(webp|png)$/.test(u)).sort());
assert.equal(setup.audit.decoded.length,36);
assert(setup.audit.decoded.every(([,seconds]) => seconds>0));
assert.equal(Object.keys(setup.audit.images).length,57);
if (existsSync(root+'/started.jsonl')) assert.deepEqual(rows('started').map(id),attempts.map(id));

const totals = values => values.reduce((a,b)=>a+b,0);
const summarize = values => {
  const sorted = [...values].sort((a,b)=>a-b);
  const mid = Math.floor(sorted.length/2);
  const median = (sorted[mid]+sorted[Math.floor((sorted.length-1)/2)])/2;
  return [median,sorted[Math.ceil(sorted.length*.95)-1],sorted.at(-1)].map(v=>+v.toFixed(2));
};

function measure(row) {
  const { sample:m, detail:d, positions, name } = row;
  const [line, ...keys] = config.cases[name];
  const chess = new Chess();
  assert.deepEqual(positions,line.split(' ').map(move => {
    chess.move(move);
    return chess.fen();
  }));
  const common = { menu:row.menu, heap:row.heap };
  if (row.condition==='light') {
    assert(d.active && d.idle>d.tap);
    return { ...common, complete:d.idle-d.tap };
  }
  assert(m.both && m.skip && keys.every(k=>m.seen.includes(k)) && !m.probeError);
  assert.deepEqual(positions,m.moves.map(move=>move.fen));
  assert.equal(d.commits.length,positions.length);
  assert(d.commits.every(([,ok])=>ok));
  assert(d.available && d.prepare<=d.prepared && d.prepared<=d.start);
  assert(d.start<d.impact && d.impact<d.finish && d.finish<=d.unlock && d.unlock<=d.boardUnlock);
  const commit = d.commits.at(-1)[0];
  assert(d.boardUnlock<=commit && commit<=m.complete);
  const intended = ['pawn','rook'].includes(name) ? 1900 : 3350;
  assert.equal(d.maxDelay,intended);
  assert(d.frames.length && d.frames.every(f=>f[5]===1));
  assert(d.smooth && d.threshold===200 && d.history===10);
  assert(Math.abs(d.wallFinish-d.wallStart-(d.finish-d.start))<5,'Wall clock divergence');
  const raw = d.frames.map(f=>f[1]);
  const processed = d.frames.map(f=>f[2]);
  const pacing = d.frames.map((f,i)=>f[0]-(i ? d.frames[i-1][0] : d.start));
  // PRE_STEP sees the counter *after* smoothDelta decremented it.
  const clamped = d.frames[0][3]>0 ? d.frames[0][3]+1 : 0;
  const cooldownLoss = totals(raw.slice(0,clamped).map(v=>Math.max(0,v-1000/60)));
  const metrics = {
    cooldownLoss, scene:d.sceneFinish-d.sceneStart,
    ...common, ready:m.ready-m.start, first:m.moves[0].at-m.start,
    feedback:m.visual-m.tap, skip:m.skip-m.tap, prepare:d.prepared-d.prepare,
    presenter:d.start-m.tap, actor:m.actor-m.tap, pair:m.both-m.tap, impact:d.impact-m.tap,
    intended, playback:d.finish-d.start, wall:d.wallFinish-d.wallStart,
    raw:totals(raw), processed:totals(processed), frames:raw.length,
    initialCooldown:d.frames[0][3], slowFrames:raw.filter(t=>t>50).length,
    overThreshold:raw.filter(t=>t>d.threshold).length, unfocused:d.frames.filter(f=>!f[4]).length,
    frameP95:summarize(pacing)[1], longestFrame:Math.max(...pacing),
    unlock:d.unlock-m.tap, boardUnlock:d.boardUnlock-m.tap, commit:commit-m.tap,
    postFinish:commit-d.finish, react:m.complete-commit, complete:m.complete-m.tap,
    initialRGBA:m.initial.rgbaBytes, finalRGBA:m.final.rgbaBytes
  };
  assert(Object.values(metrics).every(Number.isFinite));
  return metrics;
}

const groups = {};
for (const row of attempts) {
  assert(expected.delete(id(row)), 'Unexpected or duplicate '+id(row));
  const group = groups[row.name+'/'+row.condition] ??= { attempts:0, failures:[], values:{} };
  group.attempts++;
  try {
    assert.deepEqual(row.errors,[]);
    for (const [metric,value] of Object.entries(measure(row))) {
      (group.values[metric] ??= []).push(value);
    }
  } catch (error) {
    process.exitCode=1;
    group.failures.push([id(row),error.message]);
  }
}
for (const group of Object.values(groups)) {
  for (const key of Object.keys(group.values)) group.values[key] = summarize(group.values[key]);
}
console.log(JSON.stringify({ missing:[...expected], groups },null,2));
assert.equal(expected.size,0,'Incomplete run');
