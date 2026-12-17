import React, { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster, toast } from 'sonner';
import { useApp } from './stores/app';
import { RoleBoundary } from './components/RoleBoundary';
import { AppLayout } from './layouts/AppLayout';
import { AuthPage } from './pages/AuthPage';
import { Dashboard } from './pages/Dashboard';
import { Links } from './pages/Links';
import { LinkDetail } from './pages/LinkDetail';
import { Experiments } from './pages/Experiments';
import { QRCodes } from './pages/QRCodes';
import { Organization, Campaigns, Domains, Health, Approvals, ActivityLogs } from './pages/Management';
import { Team } from './pages/Team';
import { Settings } from './pages/Settings';
import { Developers } from './pages/Developers';
import { Reports } from './pages/Reports';
import { Security } from './pages/Security';
import { NotificationHistory } from './pages/Notifications';
import { Admin } from './pages/Admin';
import { PublicLayout, Landing, Help, Legal, Abuse, SharedReport, NotFound } from './pages/Public';
import './styles.css';
import './workspace.css';
const client = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30000, refetchOnWindowFocus: false, retry: 1 },
    mutations: { retry: false },
  },
});
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="empty">
        <h1>Unable to display this page</h1>
        <p>Please reload and try again.</p>
        <button className="button button-primary" onClick={() => window.location.reload()}>
          Reload
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
function App() {
  useEffect(() => {
    const onReject = (event: PromiseRejectionEvent) => {
      toast.error(
        event.reason instanceof Error
          ? event.reason.message
          : 'The action could not be completed. Please retry.',
      );
      event.preventDefault();
    };
    const navigation = (event: MouseEvent) => {
      const anchor = (event.target as Element)?.closest('a');
      if (
        anchor &&
        anchor.href &&
        !anchor.href.startsWith(`${location.origin}${location.pathname}#`) &&
        document.querySelector('[data-dirty="true"]') &&
        !window.confirm('You have unsaved changes. Discard them and leave this page?')
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener('unhandledrejection', onReject);
    document.addEventListener('click', navigation, true);
    return () => {
      window.removeEventListener('unhandledrejection', onReject);
      document.removeEventListener('click', navigation, true);
    };
  }, []);
  const theme = useApp((s) => s.theme);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () =>
      document.documentElement.classList.toggle(
        'dark',
        theme === 'dark' || (theme === 'system' && media.matches),
      );
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);
  return (
    <ErrorBoundary>
      <QueryClientProvider client={client}>
        <BrowserRouter>
          <a href="#main" className="sr-only focus:not-sr-only">
            Skip to main content
          </a>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route index element={<Landing />} />
              <Route path="features" element={<Landing featuresOnly />} />
              {['login', 'register', 'forgot-password', 'reset-password', 'verify-email', 'invitation'].map(
                (mode) => (
                  <Route key={mode} path={mode} element={<AuthPage mode={mode} />} />
                ),
              )}
              <Route path="help" element={<Help />} />
              <Route path="privacy" element={<Legal kind="privacy" />} />
              <Route path="terms" element={<Legal kind="terms" />} />
              <Route path="abuse" element={<Abuse />} />
              <Route path="shared/:token" element={<SharedReport />} />
            </Route>
            <Route path="app" element={<AppLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="links" element={<Links />} />
              <Route path="links/:id" element={<LinkDetail />} />
              <Route path="organization" element={<Organization />} />
              <Route path="qr-codes" element={<QRCodes />} />
              <Route path="campaigns" element={<Campaigns />} />
              <Route path="analytics" element={<Dashboard analyticsOnly />} />
              <Route path="experiments" element={<Experiments />} />
              <Route path="health" element={<Health />} />
              <Route path="approvals" element={<Approvals />} />
              <Route path="team" element={<Team />} />
              <Route path="domains" element={<Domains />} />
              <Route
                path="security"
                element={
                  <RoleBoundary minimum="ADMIN">
                    <Security />
                  </RoleBoundary>
                }
              />
              <Route
                path="developers"
                element={
                  <RoleBoundary minimum="ADMIN">
                    <Developers />
                  </RoleBoundary>
                }
              />
              <Route
                path="activity"
                element={
                  <RoleBoundary minimum="ADMIN">
                    <ActivityLogs />
                  </RoleBoundary>
                }
              />
              <Route path="settings" element={<Settings />} />
              <Route path="reports" element={<Reports />} />
              <Route path="notifications" element={<NotificationHistory />} />
              <Route path="admin" element={<Admin />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
        <Toaster richColors closeButton position="bottom-right" />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
