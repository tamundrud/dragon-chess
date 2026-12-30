import { pool, reusable, stored, validateRelease, verified, type Resource } from './integrity';
import { ensureControl, report } from './worker';

const marker = '/__complete';
const recovery = '/__recovery';

// Either record alone is recovery-only. Never delete the last valid one.
async function revoke(cache: Cache, releaseId: string) {
  const pin = await cache.match(recovery);
  if (pin?.status === 200 && await pin.text() === releaseId) await cache.delete(marker);
}

async function download(file: Resource, signal: AbortSignal) {
  const timeout = new AbortController();
  const cancel = () => timeout.abort();
  signal.throwIfAborted();
  signal.addEventListener('abort', cancel);
  const timer = setTimeout(cancel, 60000);
  try {
    const response = await fetch(file.url, {
      cache: 'no-store', redirect: 'error', mode: 'same-origin',
      signal: timeout.signal, headers: { 'X-Dragon-Download': '1' },
    });
    const data = await verified(response, file);
    if (!data) throw new Error('Invalid file ' + file.url);
    return data;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
  }
}

export class Busy extends Error {}

// The same operation prepares, resumes or runs a full check and repairs damage.
export async function verifyAndRepair(signal: AbortSignal, progress: (bytes: number, total: number) => void) {
  signal.throwIfAborted();
  await ensureControl();
  signal.throwIfAborted();
  return navigator.locks.request('dragon-chess-install', { ifAvailable: true }, async lock => {
    if (!lock) throw new Busy();
    const { release } = await report('inventory');
    await validateRelease(release, new URL(import.meta.url).pathname);
    progress(0, release.totalBytes);
    const current = await navigator.serviceWorker.getRegistration();
    if (!current || current.waiting) throw new Error('Release changed');
    const cache = await caches.open('dragon-chess-v1-' + release.releaseId);
    const pending: Resource[] = [];
    let bytes = 0;
    let invalidated: Promise<void> | undefined;
    await pool(release.resources, signal, async file => {
      const response = await cache.match(file.url);
      if (!await reusable(response, file)) {
        await (invalidated ??= revoke(cache, release.releaseId));
        pending.push(file);
      } else {
        progress(bytes += file.bytes, release.totalBytes);
      }
    });
    const remaining = release.totalBytes - bytes;
    const estimate = await navigator.storage?.estimate?.().catch(() => undefined);
    if (estimate?.quota != null && estimate.usage != null && remaining > estimate.quota - estimate.usage) {
      throw new DOMException('Insufficient space', 'QuotaExceededError');
    }
    await pool(pending, signal, async (file, lane) => {
      const data = await download(file, lane);
      lane.throwIfAborted();
      await cache.put(file.url, stored(data, file));
      progress(bytes += file.bytes, release.totalBytes);
    });
    if (pending.length) await pool(release.resources, signal, async file => {
      const response = await cache.match(file.url);
      if (!await reusable(response, file)) throw new Error('Readback failed ' + file.url);
    });
    const candidate = await report('candidate');
    const registration = await navigator.serviceWorker.getRegistration();
    if (candidate.status !== 'complete' || candidate.release.releaseId !== release.releaseId ||
        !registration || registration.waiting || registration.installing) throw new Error('Release changed');
    signal.throwIfAborted();
    // Pin only a fully verified candidate. Repair can now revoke readiness
    // without needing free space to establish recovery routing.
    await cache.put(recovery, new Response(release.releaseId));
    signal.throwIfAborted();
    await cache.put(marker, new Response(release.releaseId));
    const committed = await report('status');
    if (committed.status !== 'complete' || committed.release.releaseId !== release.releaseId) {
      throw new Error('Incomplete release');
    }
  });
}
