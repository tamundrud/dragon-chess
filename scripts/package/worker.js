// The production packager prepends the generated inventory as release.
const prefix = 'dragon-chess-v1-';
const name = prefix + release.releaseId;
const marker = '/__complete';
const files = new Map(release.resources.map(file => [file.url, file]));

self.addEventListener('install', event => {
  // Until O6, never displace a working version on automatic update.
  if (self.registration.active) event.waitUntil(navigator.locks.request('dragon-chess-install', async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== name && await caches.match(marker, { cacheName: key })) {
        throw new Error('Keep installed release');
      }
    }
  }));
});
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

async function marked(cache) {
  const response = await cache.match(marker);
  return response?.status === 200 && await response.text() === release.releaseId;
}

async function resolve(cache, file) {
  const response = await cache.match(file.url);
  if (response?.status === 200 && !response.redirected &&
      response.headers.get('content-type') === types[file.url.split('.').pop()] &&
      !response.headers.has('content-range') && response.headers.get('x-dragon-sha256') === file.sha256 &&
      response.headers.get('content-length') === String(file.bytes)) return response;
}

async function inspect(candidate) {
  const cache = await caches.open(name);
  if (!candidate && !await marked(cache)) return 'empty';
  // Resolve using the fetch handler's own lookup without reading asset bodies.
  for (const file of files.values()) {
    if (!await resolve(cache, file)) return 'incomplete';
  }
  return candidate || await marked(cache) ? 'complete' : 'incomplete';
}

self.addEventListener('message', event => {
  const action = event.data;
  if (!event.ports[0] || !['inventory', 'status', 'candidate'].includes(action)) return;
  event.waitUntil((async () => {
    const status = action === 'inventory' ? null : await inspect(action === 'candidate');
    event.ports[0].postMessage({ release, status });
  })().catch(() => event.ports[0].postMessage(null)));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin ||
      request.headers.has('range') || request.headers.has('x-dragon-download')) return;
  if (url.pathname === '/inventory.json' && !url.search) {
    event.respondWith(new Response(JSON.stringify(release, null, 2) + '\n', {
      headers: { 'content-type': 'application/json' },
    }));
    return;
  }
  const navigation = request.mode === 'navigate' && ['/', '/index.html'].includes(url.pathname);
  const file = files.get(navigation ? '/index.html' : url.pathname + url.search);
  if (!file) return;
  event.respondWith((async () => {
    let installed = false;
    try {
      const cache = await caches.open(name);
      installed = await marked(cache);
      if (installed) {
        const local = await resolve(cache, file);
        if (local) return local;
      }
    } catch {
      // Storage may be disabled. Online play still works.
    }
    if (!installed) return fetch(request);
    // An evicted module or document must be recoverable online. Never mix
    // newer network bytes into a marked release, even for unversioned art.
    const response = await fetch(file.url, { redirect: 'error', cache: 'no-store' });
    if (response.status !== 200) return Response.error();
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength !== file.bytes) return Response.error();
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hex = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
    if (hex !== file.sha256) return Response.error();
    return new Response(bytes, { headers: { 'content-type': types[file.url.split('.').pop()] } });
  })());
});
