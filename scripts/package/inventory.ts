import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const paths = {
  shell: /^\/(?:index\.html|assets\/index-[\w-]+\.(?:css|js))$/,
  battle: /^\/art\/(?:(?:fireworm|finale|knights|bishops|batch[456])\/[\w-]+\.webp|fireworm\/rig\.png)$/,
  environment: /^\/art\/environment\/[\w-]+\.webp$/,
  board: /^\/art\/board-pieces\/pieces\.(?:webp|json)$/,
  audio: /^\/assets\/audio\/[\w-]+\.mp3$/,
  manifest: /^\/manifest\.webmanifest$/,
  icon: /^\/icons\/(?:192|512|apple|maskable)\.png$/,
};
export type Category = keyof typeof paths;
export type Entry = { url: string; category: Category };

export function validate(entries: Entry[]) {
  const urls = new Set<string>();
  for (const { url, category } of entries) {
    assert(paths[category].test(url), 'Invalid ' + category + ' URL ' + url);
    assert(!urls.has(url), 'Duplicate URL ' + url);
    urls.add(url);
  }
  return [...urls].sort();
}

function digest(data: Buffer | string) {
  return createHash('sha256').update(data).digest('hex');
}

export function inventory(root: string, entries: Entry[]) {
  const expected = validate(entries);
  const files = readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(file => !file.isDirectory()).map(file => {
      assert(file.isFile(), 'Invalid output ' + file.name);
      return '/' + relative(root, join(file.parentPath, file.name)).split(sep).join('/');
    });
  assert.deepEqual(files.sort(), expected, 'Missing or unexpected output');
  const resources = expected.map(url => {
    const { category } = entries.find(entry => entry.url === url)!;
    const data = readFileSync(join(root, url));
    assert(data.length, 'Empty resource ' + url);
    checkMedia(url, data);
    if (category === 'icon') {
      const size = url.includes('apple') ? 180 : url.includes('192') ? 192 : 512;
      assert(data.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
        && data.readUInt32BE(16) === size && data.readUInt32BE(20) === size, 'Invalid icon ' + url);
    }
    return { url, category, bytes: data.length, sha256: digest(data) };
  });
  const version = 1;
  const releaseId = digest(JSON.stringify({ version, resources }));
  const totalBytes = resources.reduce((sum, entry) => sum + entry.bytes, 0);
  return { version, releaseId, totalBytes, resources };
}

// Catch mislabelled and truncated containers before publishing a digest.
// Playwright also decodes the full payloads in a browser.
export function checkMedia(url: string, data: Buffer) {
  if (url.endsWith('.webp')) {
    assert(data.length > 20 && data.toString('ascii', 0, 4) === 'RIFF'
      && data.readUInt32LE(4) + 8 === data.length && data.toString('ascii', 8, 12) === 'WEBP', url);
  } else if (url.endsWith('.png')) {
    assert(data.length > 44 && data.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
      && data.toString('ascii', 12, 16) === 'IHDR' && data.toString('ascii', data.length - 8, data.length - 4) === 'IEND', url);
  } else if (url.endsWith('.mp3')) {
    const offset = data.toString('ascii', 0, 3) === 'ID3'
      ? 10 + data.subarray(6, 10).reduce((size, b) => size * 128 + b, 0) : 0;
    assert(data.length > offset + 4 && data[offset] === 255 && (data[offset + 1] & 224) === 224, url);
  }
}
