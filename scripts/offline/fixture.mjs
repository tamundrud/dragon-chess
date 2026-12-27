import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';

export const revision = 'c05bc8e48d49b0cd7068221162492b86dd372f5b';
export const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
export function inventory(root) {
  const git = (...args) => execFileSync('git', args, { cwd:root, encoding:'utf8' }).trim();
  assert.equal(git('rev-parse','HEAD'), revision);
  assert.equal(git('status','--porcelain','-uno'), '');
  assert.equal(hash(root+'/package-lock.json'), hash('package-lock.json'));
  const files = [], excluded = [];
  for (const name of readdirSync(root+'/dist',{recursive:true,withFileTypes:true})) {
    if (!name.isFile()) continue;
    const path = name.parentPath+'/'+name.name;
    const url = path.slice(root.length+5);
    const bytes = readFileSync(path);
    const item = { url, bytes:bytes.length, sha256:hash(path) };
    if (/^\/(index\.html|assets\/index-[\w-]+\.(js|css)|art\/.+\.(webp|json)|art\/fireworm\/rig.png|assets\/audio\/.+\.mp3)$/.test(url)) {
      item.transfer = /\.(html|css|js|json)$/.test(url) ? gzipSync(bytes,{level:9}).length : item.bytes;
      files.push(item);
    } else excluded.push(item);
  }
  assert.equal(files.length,97);
  // Pin every body, including the generated shell, independently of ignored dist/.
  const pairs = files.map(f => [f.url, f.sha256]).sort();
  const digest = createHash('sha256').update(JSON.stringify(pairs)).digest('hex');
  assert.equal(digest, '9b9ee081e53e4b04ffc9e333b914047c40e0b1b89aebb92bc74a7bc6d9288f24',
    'Unexpected build. Use a fresh, full fixture checkout.');
  return { revision, src:git('rev-parse','HEAD:src'), public:git('rev-parse','HEAD:public'),
    lock:hash('package-lock.json'), files, excluded };
}

// Only this disposable loopback origin can register the cache-only worker.
export async function prepare(root, files, launch) {
  const types = { js:'application/javascript', css:'text/css', json:'application/json',
    html:'text/html', mp3:'audio/mpeg', png:'image/png', webp:'image/webp' };
  const server = createServer((req,res)=>{
    res.setHeader('Cache-Control','no-store');
    if (req.url === '/install') return res.writeHead(200,{'Content-Type':'text/html'}).end('<title>Fixture</title>');
    if (req.url === '/mock.js') return res.writeHead(200,{'Content-Type':types.js}).end(`
      self.onfetch=e=>e.respondWith(caches.match(new URL(e.request.url).pathname==='/' ?
        '/index.html' : e.request).then(r=>r||Response.error()))`);
    if (!files.some(f=>f.url===req.url)) return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':types[req.url.split('.').at(-1)]}).end(readFileSync(root+'/dist'+req.url));
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const origin = 'http://127.0.0.1:'+server.address().port;
  let context, result;
  try {
    context = await launch();
    const page = context.pages()[0];
    await page.goto(origin+'/install');
    result = await page.evaluate(async urls=>{
      localStorage.dragon_chess_settings_v1 = JSON.stringify({ effectsVolume:0.63 });
      await navigator.serviceWorker.register('/mock.js');
      await navigator.serviceWorker.ready;
      const cache = await caches.open('fixture');
      const start = performance.now();
      await cache.addAll(urls);
      return { populate:performance.now()-start, estimate:await navigator.storage.estimate() };
    },files.map(f=>f.url));
  } finally {
    try { await context?.close(); }
    finally { await new Promise(resolve=>server.close(resolve)); }
  }
  await assert.rejects(fetch(origin),e=>e.cause?.code==='ECONNREFUSED');
  return { origin, refused:true, ...result };
}

export async function verify(files) {
  if (navigator.onLine || !navigator.serviceWorker.controller ||
      JSON.parse(localStorage.dragon_chess_settings_v1).effectsVolume !== 0.63) throw Error('Restart verification failed');
  const audio = new OfflineAudioContext(1,1,44100);
  const decoded = [], images = {};
  for (const {url,sha256} of files) {
    const response = await fetch(url);
    const bytes = await response.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256',bytes);
    if (!response.ok || new Uint8Array(digest).toHex() !== sha256) throw Error('Bad response '+url);
    if (url.endsWith('.mp3')) decoded.push([url,(await audio.decodeAudioData(bytes)).duration]);
    if (/\.(webp|png)$/.test(url)) {
      const bitmap = await createImageBitmap(new Blob([bytes]));
      images[url] = [bitmap.width,bitmap.height];
      bitmap.close();
    }
  }
  return { decoded, images, estimate:await navigator.storage.estimate(), verified:files.length };
}
