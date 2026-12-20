import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {summarize} from './summary.mjs';

const read = (directory, filename) => readFileSync(resolve(directory,filename),'utf8').trim();
function load(directory) {
  const config = JSON.parse(read(directory,'config.json'));
  const rows = read(directory,'attempts.jsonl').split('\n').map(line=>JSON.parse(line));
  if (new Set(rows.map(row=>row.id)).size !== rows.length) throw Error('Duplicate attempt IDs');
  if (rows.some(row => row.complete != null && typeof row.movesVerified !== 'boolean')) {
    throw Error('Missing position verification. Run audit.mjs and report the audited directory.');
  }
  return { config, rows };
}
const [directory,reference] = process.argv.slice(2);
const data = load(directory);
const base = reference ? load(reference) : data;
const groups = summarize(data,base);
console.log(JSON.stringify({sha:data.config.sha, reference:base.config.sha,
  comparison:reference?'matched reference':'within baseline, centered on group median', groups},null,2));
