/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { lazy, Suspense } from 'react';
const FirewormPreview = import.meta.env.DEV ? lazy(() => import('./game/preview/FirewormPreview')) : null;
import { GameShell } from './game/GameShell';

export default function App() {
  if (FirewormPreview && new URLSearchParams(window.location.search).get('preview') === 'fireworm') {
    return <Suspense fallback={<p>Loading Fireworm…</p>}><FirewormPreview /></Suspense>;
  }
  return <GameShell />;
}
