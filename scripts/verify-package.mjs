// Independent O2 audit. Derive expected records from disk and the O1 evidence,
// without trusting paths in the new inventory or importing the build plugin.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const root = process.argv[2] ?? 'dist';
const baseline = JSON.parse(readFileSync(new URL('../docs/reviews/phase-8d-o1/inventory.json', import.meta.url)));
const gameplay = baseline.files.filter(f => /^\/(art|assets\/audio)\//.test(f.url));
assert.equal(gameplay.length, 94);
// R3 replaces the shared victory cue and adds two illustrated pose sheets.
for (const side of ["w", "b"]) {
  gameplay.push({ url: "/art/finale/" + side + ".webp" });
  for (const suffix of ["", "_fast"]) {
    gameplay.push({ url: "/assets/audio/victory_" + side + suffix + ".mp3" });
  }
}

const expected = new Map([
  ['/index.html', 'shell'],
  ['/manifest.webmanifest', 'manifest'],
  ...['192', '512', 'maskable', 'apple'].map(name => [`/icons/${name}.png`, 'icon']),
]);
for (const { url } of gameplay) {
  if (url === "/assets/audio/victory.mp3") continue;
  const group = url.split('/')[2];
  expected.set(url, ({ 'board-pieces': 'board', environment: 'environment', audio: 'audio' })[group] ?? 'battle');
}

const urls = [];
assert(lstatSync(root).isDirectory());
for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (entry.isDirectory()) continue;
  assert(entry.isFile(), `Non-regular file: ${entry.name}`);
  const url = '/' + relative(root, join(entry.parentPath, entry.name)).split(sep).join('/');
  urls.push(url);
}
for (const suffix of ['js', 'css']) {
  const matches = urls.filter(url => /^\/assets\/index-[\w-]+\.(js|css)$/.test(url) && url.endsWith('.' + suffix));
  assert.equal(matches.length, 1, `Expected one Vite ${suffix} entry`);
  expected.set(matches[0], 'shell');
}
assert.deepEqual(urls.sort(), [...expected.keys(), '/inventory.json', '/sw.js'].sort(), 'Unexpected or missing output');

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const transfer = { gzip6: 0, gzip9: 0 };
function measure(url) {
  const bytes = readFileSync(join(root, url));
  assert(bytes.length > 0, `Empty resource: ${url}`);
  const text = /\.(html|css|js|json|webmanifest)$/.test(url);
  transfer.gzip6 += text ? gzipSync(bytes, { level: 6 }).length : bytes.length;
  transfer.gzip9 += text ? gzipSync(bytes, { level: 9 }).length : bytes.length;
  return bytes;
}

const resources = [...expected.keys()].sort().map(url => {
  const body = measure(url);
  return { url, category: expected.get(url), bytes: body.length, sha256: hash(body) };
});
const totalBytes = resources.reduce((n, file) => n + file.bytes, 0);
const releaseId = hash(JSON.stringify({ version: 1, resources }));
const inventory = measure('/inventory.json');
assert.deepEqual(JSON.parse(inventory), { version: 1, releaseId, totalBytes, resources });

const worker = measure('/sw.js');
assert.equal(worker.toString(), `const release = ${JSON.stringify(JSON.parse(inventory))};\nconst types = ${readFileSync('src/offline/media.json', 'utf8')};\n${readFileSync('scripts/package/worker.js', 'utf8')}`);
const categories = Object.fromEntries(Object.entries(Object.groupBy(resources, file => file.category))
  .map(([name, files]) => [name, { count: files.length, bytes: files.reduce((sum, f) => sum + f.bytes, 0) }]));
const changed = gameplay.filter(old => resources.find(file => file.url === old.url)?.sha256 !== old.sha256);
console.log(JSON.stringify({
  releaseId, resources: resources.length, totalBytes,
  inventoryBytes: inventory.length, workerBytes: worker.length, installationBytes: totalBytes + inventory.length + worker.length,
  ...transfer, categories, changedSinceO1: changed.map(file => file.url),
}, null, 2));
