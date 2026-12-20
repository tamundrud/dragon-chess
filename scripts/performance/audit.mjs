// Recompute retained timings and verify every position against the raw browser observations.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { metrics } from './metrics.mjs';

const directory = process.argv[2];
const read = path => readFileSync(resolve(directory,path),'utf8');
const config = JSON.parse(read('config.json'));
for (const line of read('attempts.jsonl').trim().split('\n')) {
  const row = JSON.parse(line);
  if (row.ready != null) {
    const {m,log} = JSON.parse(read(row.id+'.json'));
    for (const [key,value] of Object.entries(metrics(m,log))) assert.deepEqual(row[key],value,row.id+' '+key);
    const chess = new Chess();
    const moves = config.cases[row.name][0].split(' ');
    row.movesVerified = m.moves.length === moves.length && moves.every((move,i) => {
      chess.move(move);
      return chess.fen() === m.moves[i].fen;
    });
    if (!row.movesVerified && !row.errors.length) throw Error('Unreported position mismatch '+row.id);
    // Keep the defender deadline evidence without archiving network chunks.
    row.pawnTransfers = log.filter(r => r.path.includes('/batch6/')).map(r =>
      [r.path.split('/').at(-1), r.end ? Math.round(r.end-r.start) : null, r.failure ?? r.status]);
    if (!row.pawnTransfers.length) delete row.pawnTransfers;
  }
  console.log(JSON.stringify(row));
}
