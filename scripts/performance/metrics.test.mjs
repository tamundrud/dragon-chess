import {test} from 'vitest';
import assert from 'node:assert/strict';
import {networkAt, metrics} from './metrics.mjs';

test('charge received bytes at the cut and keep the eventual cost of outstanding art', () => {
  const log = [
    {path:'/menu.webp',start:1,end:20,bytes:500},
    {path:'/table.webp',start:12,end:14,bytes:120},
    {path:'/cue.mp3',start:15,end:18,bytes:20},
    {path:'/knight.png',start:17,chunks:[[18,10],[20,30],[23,90]],end:25,bytes:130},
    {path:'/later.webp',start:22,end:26,bytes:500}
  ];
  assert.deepEqual(networkAt(log,10,20),{ count:3,art:160,bytes:180,requestedArtFinal:250,
    pending:['/knight.png'],failed:[] });
  assert.equal(networkAt(log,10,30).bytes,770);
});

test('unresolved and failed images never count as free completed downloads', () => {
  const log = [{path:'/lost.webp',start:2,chunks:[[3,10]],end:4,failure:'aborted'}];
  assert.equal(networkAt(log,1,3).requestedArtFinal,null);
  assert.deepEqual(networkAt(log,1,4).failed,['/lost.webp']);
  assert.equal(networkAt(log,1,4).bytes,10);
});

test('a finished move cannot stand in for missing illustrated combatants', () => {
  const row = metrics({start:1,ready:70,origin:100,until:200,moves:[{at:80}],
    resources:[],tap:90,phases:{preparing:91},complete:140,actor:110,frames:[1,9,5]},[]);
  assert.equal(row.both,null);
  assert.equal(row.tenNet,null);
  assert.equal(row.move,79);
  assert.equal(row.preparing,1);
  assert.equal(row.choreography,30);
  assert.equal(row.complete,50);
  assert.equal(row.p95Gap,9);
});

test('a readiness timeout does not report a free startup', () => {
  const row = metrics({start:1,origin:100,until:200,moves:[],phases:{},frames:[],
    resources:[['/already.webp',2,10,500,800]]},[]);
  for (const key of ['readyNet','resourceTransfer','resourceArt','encodedArt']) assert.equal(row[key],null);
});
