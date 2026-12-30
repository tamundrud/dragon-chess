import { webcrypto } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pool, reusable, sha256, stored, validateRelease, verified } from '../offline/integrity';

const bytes = new TextEncoder().encode('abc').buffer;
const file = {
  url: '/assets/app.js', category: 'shell', bytes: 3,
  sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
};

describe('offline integrity', () => {
  beforeEach(() => { vi.stubGlobal('crypto', webcrypto); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('binds the running bundle and exact resource list to release identity', async () => {
    const resources = [file, { ...file, url: '/index.html' }];
    const version = 1;
    const releaseId = await sha256(new TextEncoder().encode(JSON.stringify({ version, resources })).buffer);
    const release = { resources, version, releaseId, totalBytes: 6 };
    await validateRelease(release, file.url);
    await expect(validateRelease(release, '/assets/stale.js')).rejects.toThrow();
    await expect(validateRelease({ ...release, totalBytes: 7 }, file.url)).rejects.toThrow();
    resources.reverse();
    await expect(validateRelease(release, file.url)).rejects.toThrow();
  });

  it('rejects partial, damaged, unreadable and wrong-type cached responses', async () => {
    expect(await reusable(stored(bytes, file), file)).toBe(true);
    const wrong = stored(bytes, file);
    wrong.headers.set('Content-Type', 'text/plain');
    expect(await reusable(wrong, file)).toBe(false);
    for (const response of [
      new Response(bytes, { status: 206 }), new Response('ab'), new Response('abd'),
      new Response(bytes, { headers: { 'Content-Range': 'bytes 0-2/3' } }),
      new Response(new ReadableStream({ start(c) { c.error(new Error('disk')); } })),
    ]) expect(await verified(response, file)).toBeUndefined();
  });

  it('bounds concurrency and drains outstanding writes on failure', async () => {
    let finish!: () => void;
    const barrier = new Promise<void>(resolve => { finish = resolve; });
    const started: number[] = [];
    const settled: number[] = [];
    const result = pool([1, 2, 3, 4, 5], new AbortController().signal, async n => {
      started.push(n);
      if (n === 2) throw new Error('write failed');
      await barrier;
      settled.push(n);
    });
    expect(started).toEqual([1, 2, 3, 4]);
    finish();
    await expect(result).rejects.toThrow('write failed');
    expect(settled).toEqual([1, 3, 4]);
  });

  it('does not start cancelled work', async () => {
    const visit = vi.fn();
    await expect(pool([1], AbortSignal.abort(), visit)).rejects.toMatchObject({ name: 'AbortError' });
    expect(visit).not.toHaveBeenCalled();
  });
});
