import types from './media.json';
import { boardSources, portraitIds } from '../game/characters/boardPieceArt';

export type Resource = { url: string; bytes: number; sha256: string; category: string };
export type Release = { version: number; resources: Resource[]; releaseId: string; totalBytes: number };

export async function sha256(bytes: ArrayBuffer) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}

export async function validateRelease(release: Release, modulePath: string) {
  const { version, resources, releaseId, totalBytes } = release;
  const encoded = new TextEncoder().encode(JSON.stringify({ version, resources }));
  if (version !== 1 || await sha256(encoded.buffer) !== releaseId ||
      totalBytes !== resources.reduce((sum, r) => sum + r.bytes, 0) ||
      ![modulePath, '/index.html'].every(url => resources.some(r => r.category === 'shell' && r.url === url))) {
    throw new Error('Release mismatch. Reopen the game.');
  }
}

function mediaType(file: Resource) {
  return types[file.url.split('.').pop() as keyof typeof types];
}

export async function reusable(response: Response | undefined, file: Resource) {
  if (!response || response.headers.get('content-type') !== mediaType(file) ||
      response.headers.get('x-dragon-sha256') !== file.sha256 ||
      response.headers.get('content-length') !== String(file.bytes)) return false;
  return Boolean(await verified(response, file));
}

export async function verified(response: Response, file: Resource) {
  if (response.status !== 200 || response.redirected || response.headers.has('content-range') ||
      (response.url && response.url !== new URL(file.url, location.origin).href)) return;
  const data = await response.arrayBuffer().catch(() => undefined);
  if (!data || data.byteLength !== file.bytes || await sha256(data) !== file.sha256) return;
  if (file.url === boardSources[1]) {
    const { frames } = JSON.parse(new TextDecoder().decode(data));
    for (const side of Object.values(portraitIds)) {
      for (const id of Object.values(side).flat()) if (!frames?.[id]?.frame) return;
    }
  }
  return data;
}

// Store the decoded HTTP body with canonical media headers. Never replay
// Content-Encoding, Vary, cookies or other transport metadata from the server.
export function stored(data: ArrayBuffer, file: Resource) {
  return new Response(data, { headers: {
    'Content-Type': mediaType(file),
    'Content-Length': String(data.byteLength),
    'X-Dragon-SHA256': file.sha256,
  } });
}

export async function pool<T>(files: T[], signal: AbortSignal, visit: (file: T, signal: AbortSignal) => Promise<void>) {
  let next = 0;
  const stop = new AbortController();
  const cancel = () => stop.abort(signal.reason);
  signal.addEventListener('abort', cancel);
  try {
    signal.throwIfAborted();
    const lanes = Array.from({ length: Math.min(4, files.length) }, async () => {
      try {
        while (next < files.length && !stop.signal.aborted) await visit(files[next++], stop.signal);
      } catch (error) {
        stop.abort(error);
      }
    });
    // Even a non-abortable cache.put must settle before releasing the lock.
    await Promise.all(lanes);
    stop.signal.throwIfAborted();
  } finally {
    signal.removeEventListener('abort', cancel);
  }
}
