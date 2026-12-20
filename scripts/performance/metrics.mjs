// CDP monotonic timestamps are aligned to browser epoch using requestWillBeSent.
export function networkLog(cdp) {
  const requests = new Map();
  cdp.on('Network.requestWillBeSent', e => {
    if (!/^https?:/.test(e.request.url)) return;
    const offset = (e.wallTime - e.timestamp) * 1000;
    requests.set(e.requestId, { path: new URL(e.request.url).pathname, offset,
      start: e.wallTime * 1000, chunks: [] });
  });
  for (const name of ['responseReceived', 'dataReceived', 'loadingFinished', 'loadingFailed']) {
    cdp.on('Network.' + name, e => {
      const r = requests.get(e.requestId);
      if (!r) return;
      const t = e.timestamp * 1000 + r.offset;
      if (e.response) {
        r.status = e.response.status;
        r.chunks.push([t, e.response.encodedDataLength]);
      } else if (name === 'dataReceived') {
        if (e.encodedDataLength) r.chunks.push([t, e.encodedDataLength]);
      } else {
        r.end = t;
        r.bytes = e.encodedDataLength;
        r.failure = e.errorText;
      }
    });
  }
  return requests;
}

export function networkAt(requests, start, cutoff) {
  if (cutoff == null) return null;
  const result = { count: 0, bytes: 0, art: 0, requestedArtFinal: 0, pending: [], failed: [] };
  for (const r of requests) {
    if (r.start < start || r.start > cutoff) continue;
    result.count++;
    const art = /\.(webp|png|jpe?g|avif)$/i.test(r.path);
    const pending = !(r.end <= cutoff);
    if (pending) result.pending.push(r.path);
    else if (r.failure || r.status >= 400) result.failed.push(r.path);
    const bytes = !pending && r.bytes != null ? r.bytes :
      r.chunks.reduce((n, [time, size]) => time <= cutoff ? n + Math.max(0, size) : n, 0);
    result.bytes += bytes;
    if (art) {
      result.art += bytes;
      if (r.bytes == null || r.status >= 400) result.requestedArtFinal = null;
      else if (result.requestedArtFinal != null) result.requestedArtFinal += r.bytes;
    }
  }
  return result;
}

export function metrics(m, requests) {
  const elapsed = (end, start) => end != null && start != null ? Math.round(end - start) : null;
  const at = time => networkAt(requests, m.origin + m.start, time == null ? null : m.origin + time);
  const measured = Number.isFinite(m.start) && Number.isFinite(m.ready);
  const resources = m.resources.filter(r => r[1] >= m.start && r[1] <= m.ready);
  const images = resources.filter(r => /\.(png|webp)$/.test(r[0]));
  const gaps = m.frames.slice().sort((a,b) => a-b);
  return {
    ready: elapsed(m.ready, m.start), move: elapsed(m.moves[0]?.at, m.start),
    tapFromReady: elapsed(m.tap, m.ready), preparing: elapsed(m.phases.preparing, m.tap),
    visual: elapsed(m.visual, m.tap), skip: elapsed(m.skip, m.tap),
    actor: elapsed(m.actor, m.tap), both: elapsed(m.both, m.tap),
    attacking: elapsed(m.phases.attacking, m.tap), impact: elapsed(m.phases.impact, m.tap),
    choreography: elapsed(m.complete, m.actor), complete: elapsed(m.complete, m.tap),
    seen: m.seen, frames: gaps.length, p95Gap: elapsed(gaps[Math.ceil(gaps.length * .95)-1], 0),
    maxGap: elapsed(gaps.at(-1), 0), initial: m.initial, final: m.final,
    readyNet: at(m.ready), tenNet: m.ready && m.until >= m.ready + 10000 ? at(m.ready + 10000) : null,
    captureNet: at(m.complete),
    resourceTransfer: measured ? resources.reduce((sum,r) => sum + r[4], 0) : null,
    resourceArt: measured ? images.reduce((sum,r) => sum + r[4], 0) : null,
    encodedArt: measured ? images.reduce((sum,r) => sum + r[3], 0) : null,
  };
}
