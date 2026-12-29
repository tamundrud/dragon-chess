import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';

// Serve only the production package, without HTTP caching or SPA fallbacks.
export async function serveProduction(intercept) {
  const inventory = JSON.parse(readFileSync('dist/inventory.json'));
  const types = {
    js: 'application/javascript', css: 'text/css', json: 'application/json', html: 'text/html',
    mp3: 'audio/mpeg', png: 'image/png', webp: 'image/webp', webmanifest: 'application/manifest+json',
  };
  const urls = new Set([...inventory.resources.map(r => r.url), '/inventory.json', '/sw.js']);
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const url = path === '/' ? '/index.html' : path;
    if (!urls.has(url)) return res.writeHead(404).end();
    const body = readFileSync('dist' + url);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', types[url.split('.').at(-1)]);
    if (!intercept?.(url, res, body)) res.end(body);
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  return {
    origin: 'http://127.0.0.1:' + server.address().port,
    close: () => new Promise(resolve => {
      server.close(resolve);
      server.closeAllConnections();
    }),
    inventory,
  };
}
