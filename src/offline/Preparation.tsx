import { useEffect, useRef, useState } from 'react';
import { Busy, verifyAndRepair } from './prepare';
import { inspect } from './worker';

export function Preparation() {
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [total, setTotal] = useState<number | null>(null);
  const [bytes, setBytes] = useState(0);
  const [busy, setBusy] = useState(false);
  const [warning, setWarning] = useState(false);
  const running = useRef<AbortController | null>(null);
  const generation = useRef(0);

  useEffect(() => {
    let disposed = false;
    async function refresh() {
      if (running.current) return;
      const id = ++generation.current;
      setMessage('');
      setTotal(null);
      try {
        const { totalBytes, status } = await inspect();
        if (disposed || id !== generation.current) return;
        setTotal(totalBytes);
        setMessage(status === 'complete' ? 'Ready offline' : status === 'incomplete' ? 'Incomplete' : '');
      } catch {
        if (!disposed && id === generation.current) {
          setTotal(null);
          setMessage('Offline unavailable. Try current Chrome or Safari and allow storage.');
        }
      }
    }
    refresh();
    window.addEventListener('pageshow', refresh);
    window.addEventListener('focus', refresh);
    let sw: ServiceWorkerContainer | undefined;
    try {
      sw = navigator.serviceWorker;
      sw?.addEventListener('controllerchange', refresh);
    } catch {
      // inspect() reports blocked access without preventing online play.
    }
    return () => {
      disposed = true;
      running.current?.abort();
      window.removeEventListener('pageshow', refresh);
      window.removeEventListener('focus', refresh);
      sw?.removeEventListener('controllerchange', refresh);
    };
  }, [attempt]);

  async function start() {
    if (running.current) return;
    generation.current++;
    const controller = running.current = new AbortController();
    setBusy(true);
    setMessage('');
    setBytes(0);
    try {
      const persistent = await navigator.storage?.persist?.().catch(() => false);
      setWarning(!persistent);
      await verifyAndRepair(controller.signal, (verified, size) => {
        setTotal(size);
        setBytes(verified);
      });
      setMessage('Ready offline');
    } catch (error) {
      if (controller.signal.aborted) setMessage('Cancelled');
      else if (error instanceof Busy) setMessage('Another tab is preparing');
      else if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        setMessage('Not enough space. Free 50 MB and retry.');
      } else setMessage('Preparation failed. Reconnect and retry.');
    } finally {
      running.current = null;
      setBusy(false);
    }
  }

  return <section className="text-sm min-h-11" aria-label="Offline game">
    <span role="status">{busy && !total ? 'Connecting…' : busy ? `${bytes} / ${total} bytes verified` : message}</span>{' '}
    {busy && !!total && <progress className="w-20" max={total} value={bytes} />}
    {busy ? <button className="underline p-2 min-h-11" onClick={() => running.current?.abort()}>Cancel</button>
      : total !== null && <button className="underline p-2 min-h-11" onClick={start}>
        {message === 'Ready offline' ? 'Verify and repair' : 'Prepare offline'}
      </button>}
    {!busy && total === null && message && <button className="underline p-2 min-h-11" onClick={() => setAttempt(n => n + 1)}>Retry</button>}
    {warning && <div>Storage may be cleared.</div>}
  </section>;
}
