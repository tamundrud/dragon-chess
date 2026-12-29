// The production packager prepends the generated inventory as release.
const prefix = 'dragon-chess-v1-';
const name = prefix + release.releaseId;
const marker = '/__complete';
const recovery = '/__recovery';
const files = new Map(release.resources.map(file => [file.url, file]));

self.addEventListener('install', event => {
  // Until O6, never displace a working version on automatic update.
  if (self.registration.active) event.waitUntil(navigator.locks.request('dragon-chess-install', async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== name &&
          (await caches.match(marker, { cacheName: key }) || await caches.match(recovery, { cacheName: key }))) {
        throw new Error('Keep installed release');
      }
    }
  }));
});
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

async function marked(cache, key = marker) {
  const response = await cache.match(key);
  return response?.status === 200 && await response.text() === release.releaseId;
}

async function publication(cache) {
  const [ready, pinned] = await Promise.all([marked(cache), marked(cache, recovery)]);
  if (ready && pinned) return 'complete';
  return ready || pinned ? 'incomplete' : 'empty';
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
  if (!candidate) {
    const status = await publication(cache);
    if (status !== 'complete') return status;
  }
  // Resolve using the fetch handler's own lookup without reading asset bodies.
  for (const file of files.values()) {
    if (!await resolve(cache, file)) return 'incomplete';
  }
  return candidate ? 'complete' : publication(cache);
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
    let status;
    try {
      const cache = await caches.open(name);
      status = await publication(cache);
      if (status === 'empty') return fetch(request);
      const local = await resolve(cache, file);
      if (local && status === 'complete') return local;
      // Repair may have found corrupt bytes with intact metadata.
      if (local) {
        const checked = await checkBody(local, file);
        if (checked) return checked;
      }
    } catch {
      // Storage may be blocked even before the first install. Allow a new
      // online document, but never relax checks for an existing game's assets.
      if (navigation && !status) return fetch(request);
    }
    const response = await fetch(file.url, { redirect: 'error', cache: 'no-store' });
    return await checkBody(response, file) ?? Response.error();
  })());
});

async function checkBody(response, file) {
  if (response.status !== 200) return;
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength !== file.bytes) return;
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  if (hex !== file.sha256) return;
  return new Response(bytes, { headers: { 'content-type': types[file.url.split('.').pop()] } });
}
