import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {isDeepStrictEqual} from 'node:util';

const read = (directory, filename) => readFileSync(resolve(directory,filename),'utf8').trim();
function load(directory) {
  const config = JSON.parse(read(directory,'config.json'));
  const rows = read(directory,'attempts.jsonl').split('\n').map(line=>JSON.parse(line));
  if (new Set(rows.map(row=>row.id)).size !== rows.length) throw Error('Duplicate attempt IDs');
  return { config, rows };
}
function stats(values) {
  const sorted = values.filter(Number.isFinite).sort((a,b)=>a-b);
  const n = sorted.length;
  const median = n ? (sorted[Math.floor(n/2)] + sorted[Math.floor((n-1)/2)])/2 : null;
  return { n, median, max: sorted.at(-1) ?? null };
}

function validPair(row) {
  return row.movesVerified && Number.isFinite(row.both) && Number.isFinite(row.complete) &&
    Number.isFinite(row.impact);
}

const [directory,reference] = process.argv.slice(2);
const data = load(directory);
const base = reference ? load(reference) : data;
for (const field of ['profiles','cases','context','cache','browser']) {
  if (!isDeepStrictEqual(data.config[field],base.config[field])) throw Error('Unmatched ' + field);
}
const groups = [];
for (const profile of data.config.networks) {
  for (const name of data.config.scenarios) {
    for (const cold of [true,false]) {
      if (!cold && name !== 'start') continue;
      const match = row => row.name===name && row.profile===profile && row.cold===cold;
      const rows = data.rows.filter(match);
      const expected = cold ? data.config.trials : 2;

      const fields = ['ready','move','readyNet.bytes','readyNet.art','readyNet.requestedArtFinal',
        'resourceTransfer','resourceArt','encodedArt','tenNet.bytes','tenNet.art',
        'initial.rgbaBytes','initial.keys','heap'];
      if (name!=='start') fields.push('tapFromReady','preparing','visual','skip','actor','both',
        'attacking','impact','choreography','complete','p95Gap','maxGap','final.rgbaBytes',
        'captureNet.bytes','captureNet.art');
      const summary = {};
      for (const key of fields) {
        const observed = key === 'both' ? rows.filter(validPair) : rows;
        summary[key] = stats(observed.map(row => key.split('.').reduce((a,k) => a?.[k],row)));
      }
      const typical = stats(base.rows.filter(match).filter(validPair).map(row=>row.both));
      const deltas = rows.map(row => validPair(row) && typical.n ? row.both - typical.median : null);
      groups.push({ profile, name, cold, expected, recorded:rows.length,
        failed:rows.filter(r=>r.errors.length).map(r=>r.id), summary,
        ...(name==='start' ? {} : { baselinePair:typical, signedMs:deltas, delta:stats(deltas),
          skipConfirmed:rows.filter(row=>row.skipReplay===true).length }) });
    }
  }
}
console.log(JSON.stringify({sha:data.config.sha, reference:base.config.sha,
  comparison:reference?'matched reference':'within baseline, centered on group median', groups},null,2));
