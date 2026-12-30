import { validateRelease, type Release } from './integrity';

type Report = { release: Release; status: 'empty' | 'incomplete' | 'complete' };

export function report(action: 'inventory' | 'status' | 'candidate'): Promise<Report> {
  return new Promise((resolve, reject) => {
    const worker = navigator.serviceWorker.controller;
    if (!worker || worker.scriptURL !== location.origin + '/sw.js') return reject(new Error('No controller'));
    const { port1, port2 } = new MessageChannel();
    const timeout = setTimeout(() => {
      port1.close();
      reject(new Error('Worker timed out'));
    }, 15000);
    port1.onmessage = ({ data }) => {
      clearTimeout(timeout);
      port1.close();
      if (!data || worker !== navigator.serviceWorker.controller) reject(new Error('Worker unavailable'));
      else resolve(data);
    };
    worker.postMessage(action, [port2]);
  });
}

export async function inspect() {
  if (!isSecureContext || !navigator.locks || !crypto.subtle || !window.caches || !navigator.serviceWorker) {
    throw new Error('Unsupported browser');
  }
  // Online-only sessions keep their normal network path. Registration
  // and any resulting takeover happen only on explicit preparation.
  if (!navigator.serviceWorker.controller) return { totalBytes: 0, status: 'empty' };
  const { status, release } = await report('status');
  await validateRelease(release, new URL(import.meta.url).pathname);
  return { totalBytes: release.totalBytes, status };
}

export async function ensureControl() {
  const sw = navigator.serviceWorker;
  if (!sw.controller) {
    await sw.register('/sw.js', { updateViaCache: 'none' });
    if (!sw.controller) await new Promise<void>((resolve, reject) => {
      const controlled = () => {
        clearTimeout(timeout);
        resolve();
      };
      const timeout = setTimeout(() => {
        sw.removeEventListener('controllerchange', controlled);
        reject(new Error('No controller'));
      }, 15000);
      sw.addEventListener('controllerchange', controlled, { once: true });
    });
  }
}
