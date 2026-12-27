import { chromium } from '@playwright/test';
import { Chess } from 'chess.js';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { inventory, prepare, verify, hash } from './fixture.mjs';
import { observe } from './observe.mjs';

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
const [fixture,output,count='5',conditions='A',names=Object.keys(cases).join(',')] = process.argv.slice(2);
const root=resolve(fixture), out=resolve(output), trials=Number(count);
const options={ executablePath:'/usr/bin/chromium',headless:true,viewport:{width:390,height:844},
  deviceScaleFactor:Number(process.env.DPR||2), isMobile:true,hasTouch:true,
  args:process.env.CANVAS==='1'?['--disable-webgl']:[] };
assert(Number.isInteger(trials) && trials>0);
assert(conditions.split(',').every(c=>['A','B','C','light','steady'].includes(c)));
assert(names.split(',').every(n=>Object.hasOwn(cases,n)));
mkdirSync(out);
const save=(name,obj)=>writeFileSync(out+'/'+name+'.json',JSON.stringify(obj,null,2)+'\n');
process.on('uncaughtExceptionMonitor', e => save('failure', { at:new Date(), error:e.stack }));
const manifest=inventory(root);
const { installProbe } = await import(root+'/scripts/performance/probe.mjs');
save('inventory',manifest);
const profile=mkdtempSync('/tmp/dragon-profile-');
const launch=()=>chromium.launchPersistentContext(profile,options);
const config={ started:new Date(), options, trials, conditions, names, cases, node:process.version,
  harness:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
  hashes:['run','fixture','observe'].map(n=>hash('scripts/offline/'+n+'.mjs')),
  probe:hash(root+'/scripts/performance/probe.mjs'),
  versions:Object.fromEntries(['phaser','vite','chess.js','@playwright/test'].map(n=>
    [n,JSON.parse(readFileSync('node_modules/'+n+'/package.json')).version])),
  quota:existsSync('/sys/fs/cgroup/cpu.max')?readFileSync('/sys/fs/cgroup/cpu.max','utf8').trim():null };
save('config',config);
const setup=await prepare(root,manifest.files,launch);
save('setup',setup);
const context=await launch();
const cpu=()=>existsSync('/sys/fs/cgroup/cpu.stat')?readFileSync('/sys/fs/cgroup/cpu.stat','utf8'):null;
try {
  await context.setOffline(true);
  const first=context.pages()[0];
  setup.errors=[];
  watch(first,setup.errors);
  await first.goto(setup.origin);
  await first.locator('#new-game-btn').waitFor();
  setup.menu=await first.evaluate(()=>performance.now());
  setup.browser=context.browser().version();
  setup.audit=await first.evaluate(verify,manifest.files);
  assert.equal(setup.audit.decoded.length,36);
  await first.close();
  save('setup',setup);
  assert.deepEqual(setup.errors,[]);
  for (let i=0;i<trials;i++) for (const name of names.split(',')) {
    const order=conditions.split(',');
    if (i%2) order.reverse();
    for (const condition of order) {
      const row={name,condition,i,started:new Date(),errors:[],positions:[],cpuBefore:cpu()};
      appendFileSync(out+'/started.jsonl',JSON.stringify({name,condition,i,started:row.started})+'\n');
      let page;
      try {
        page=await context.newPage();
        watch(page,row.errors);
        await play(row,page);
      }
      catch(e) { row.errors.push(e.message); }
      finally {
        if (page) {
          const snapshot=await page.evaluate(()=>({detail:window.detail,sample:window.sample}))
            .catch(e=>{ row.errors.push(e.message); });
          Object.assign(row,snapshot);
          await page.close().catch(e=>row.errors.push(e.message));
        }
        row.cpuAfter=cpu();
        appendFileSync(out+'/rows.jsonl',JSON.stringify(row,(_,v)=>typeof v==='number'?Math.round(v*100)/100:v)+'\n');
        const tap=row.sample?.tap ?? row.detail?.tap;
        const idle=row.sample?.complete ?? row.detail?.idle;
        console.log(i,name,condition,{ tapToIdle:idle && tap ? idle-tap : null, errors:row.errors });
        if (row.errors.length) process.exitCode=1;
      }
    }
  }
} finally { await context.close(); }

function watch(page,errors) {
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>errors.push([r.url(),r.failure()?.errorText]));
  page.on('response',r=>{
    if (!r.ok() || (!r.url().startsWith('blob:') && !r.fromServiceWorker())) {
      errors.push([r.url(),r.status()]);
    }
  });
}

async function play(row,page) {
  const {name,condition}=row;
  const [line,...textures]=cases[name], moves=line.split(' '), plies=moves.length;
  const mode=condition==='light'?'light':'full';
  const policy=['B','C'].includes(condition) ? condition : 'A';
  await page.addInitScript(attackPresentation=>{
    const key='dragon_chess_settings_v1';
    localStorage[key]=JSON.stringify({...JSON.parse(localStorage[key]),attackPresentation});
  },name.endsWith('Arena')?'arena':'board');
  await page.goto(setup.origin);
  await page.locator('#new-game-btn').waitFor();
  row.menu=await page.evaluate(()=>performance.now());
  if (mode==='full') await page.evaluate(installProbe,{textures,plies});
  await page.tap('#new-game-btn');
  await page.waitForSelector('#game-ui[data-game-ready="true"]',{state:'attached'});
  await page.evaluate(observe,{mode,policy,plies});
  if (condition==='steady') {
    await page.waitForFunction(()=>window.afterCooldown().then(()=>true));
  }
  const box=await page.locator('#phaser-container canvas').boundingBox();
  const size=Math.floor(Math.min(box.width*.94,box.height*.94,640)/8);
  const tap=s=>page.touchscreen.tap(box.x+box.width/2+size*(s.charCodeAt(0)-100.5),
    box.y+box.height/2+size*(4.5-Number(s[1])));
  const chess=new Chess();
  for (const move of moves) {
    const {from,to}=chess.move(move);
    await tap(from);
    await tap(to);
    await page.waitForFunction(fen=>window.position()===fen,chess.fen());
    row.positions.push(await page.evaluate(()=>window.position()));
    assert.equal(row.positions.at(-1),chess.fen());
  }
  await page.waitForFunction(()=>window.sample?.complete || window.detail.idle);
  row.heap=(await (await page.context().newCDPSession(page)).send('Runtime.getHeapUsage')).usedSize;
  if (mode==='light') return;
  const {sample:m,detail:d}=await page.evaluate(()=>({sample,detail}));
  assert(!m.probeError && m.skip && m.both && d.available && d.impact && d.finish && d.unlock && d.boardUnlock);
  assert.deepEqual(m.moves.map(m=>m.fen),row.positions);
  assert.equal(d.commits.length,plies);
  assert(d.commits.every(([,ok])=>ok));
  assert.equal(d.maxDelay,name==='pawn'||name==='rook'?1900:3350);
}
