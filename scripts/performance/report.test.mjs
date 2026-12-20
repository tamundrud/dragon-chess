import {test} from 'vitest';
import assert from 'node:assert/strict';
import {summarize} from './summary.mjs';

function fixture(values, browser='chromium') {
  const config = {browser, networks:['mobile'], scenarios:['pawn'], trials:values.length};
  const rows = values.map((both,i) => ({
    id:String(i), name:'pawn', profile:'mobile', cold:true, both, impact:500, complete:900,
    movesVerified:both !== -1, errors:both == null || both === -1 ? ['invalid'] : [],
  }));
  return { config, rows };
}

function compare(candidate, reference) {
  return summarize(candidate,reference)[0];
}

test('match unequal groups to the median and keep invalid trials visible', () => {
  const candidate = fixture([70,150,-1,null,125]);
  const result = compare(candidate,fixture([90,110]));
  assert.deepEqual(result.signedMs,[-30,50,null,null,25]);
  assert.deepEqual(result.delta,{n:3,median:25,max:50});
  assert.deepEqual(result.summary.both,{n:3,median:125,max:150});
  assert.deepEqual(result.failed,['2','3']);
  const missing = compare(candidate,fixture([null]));
  assert.deepEqual(missing.delta,{n:0,median:null,max:null});
  assert.throws(() => compare(candidate,fixture([100],'other')),/Unmatched browser/);
});
