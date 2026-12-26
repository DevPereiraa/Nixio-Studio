import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { usePreferences } from '@/contexts/PreferencesContext';
import { Sidebar, TabBar } from '../navigation/Sidebar';
import { Topbar } from '../navigation/Topbar';
import { routes } from '../navigation/routes';
import { SkeletonRows } from '../ui/States';
import { ErrorBoundary } from './ErrorBoundary';

export function AppLayout() {
  const { t } = usePreferences();
  const { pathname } = useLocation();
  const section = `/${pathname.split('/')[1]}`;
  const route = routes.find((r) => r.path === section);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => { document.title = route ? `${t(route.label)} — Nixio` : 'Nixio'; }, [route, t]);
  return (
    <div className="app">
      <a className="skip-link" href="#content">{t('nav.skip')}</a>
      <Sidebar />
      <main className="main" id="content" tabIndex={-1}>
        <Topbar />
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<div className="card" style={{ marginTop: 90 }}><SkeletonRows /></div>}>
            <div className="page"><Outlet /></div>
          </Suspense>
        </ErrorBoundary>
      </main>
      <TabBar />
    </div>
  );
}
