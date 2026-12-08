import { lazy, Suspense } from 'react';

// Each page is its own bundle, so /mobile and /live never download the game engine.
const App = lazy(() => import('./App'));
const LivePage = lazy(() => import('./features/live').then((m) => ({ default: m.LivePage })));
const MobilePage = lazy(() => import('./features/mobile').then((m) => ({ default: m.MobilePage })));

/** Three pages on one site: the game at /, the plain portfolio at /mobile, live projects at /live. */
export function Root() {
  const path = window.location.pathname.replace(/\/+$/, '');
  return (
    <Suspense fallback={null}>
      {path === '/mobile' ? <MobilePage /> : path === '/live' ? <LivePage /> : <App />}
    </Suspense>
  );
}
