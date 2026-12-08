import { lazy, Suspense } from 'react';

// Each page is its own bundle, so /mobile and /live never download the game engine.
const App = lazy(() => import('./App'));
const LivePage = lazy(() => import('./features/live').then((m) => ({ default: m.LivePage })));
const MobilePage = lazy(() => import('./features/mobile').then((m) => ({ default: m.MobilePage })));
const AdminPage = lazy(() => import('./features/admin').then((m) => ({ default: m.AdminPage })));

/** One site: the game at /, the plain portfolio at /mobile, live projects at /live, and /admin. */
export function Root() {
  const path = window.location.pathname.replace(/\/+$/, '');
  return (
    <Suspense fallback={null}>
      {path === '/mobile' ? <MobilePage /> : path === '/live' ? <LivePage /> : path === '/admin' ? <AdminPage /> : <App />}
    </Suspense>
  );
}
