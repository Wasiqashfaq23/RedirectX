import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { NavLink, Outlet, Navigate, useNavigate, useLocation, Link } from 'react-router-dom';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import {
  BarChart3,
  Link2,
  QrCode,
  Megaphone,
  Settings,
  LayoutDashboard,
  Menu,
  LogOut,
  ChevronDown,
  ChevronRight,
  Mail,
  X,
} from 'lucide-react';
import { useMe, useAction } from '../hooks/data';
import { useApp } from '../stores/app';
import { api } from '../services/api';
import { Button } from '../components/ui/button';
import { Empty, Loading } from '../components/common';
import './workspace-shell.css';

const navigation = [
  ['', 'Overview', LayoutDashboard],
  ['links', 'Links', Link2],
  ['qr-codes', 'QR Codes', QrCode],
  ['campaigns', 'Campaigns', Megaphone],
  ['analytics', 'Analytics', BarChart3],
  ['settings', 'Settings', Settings],
] as const;

export function AppLayout() {
  const me = useMe();
  const nav = useNavigate();
  const location = useLocation();
  const { workspaceId, setWorkspace, setTimezone, setTheme } = useApp();
  const [mobile, setMobile] = useState(false);
  const openNavigation = useRef<HTMLButtonElement>(null);
  const closeNavigation = useRef<HTMLButtonElement>(null);
  const closeDrawer = () => {
    setMobile(false);
    requestAnimationFrame(() => openNavigation.current?.focus());
  };
  const resend = useAction(() => api.post('/auth/resend-verification'), 'Verification email requested');
  useEffect(() => {
    if (
      me.data?.data.preference?.theme &&
      ['light', 'dark', 'system'].includes(me.data.data.preference.theme)
    )
      setTheme(me.data.data.preference.theme as 'light' | 'dark' | 'system');
    if (me.data?.data.preference?.timezone) setTimezone(me.data.data.preference.timezone);
    const memberships = me.data?.data.memberships;
    if (memberships?.length && !memberships.some((m) => m.workspace.id === workspaceId))
      setWorkspace(memberships[0].workspace.id);
  }, [me.data, workspaceId, setWorkspace, setTimezone, setTheme]);
  useLayoutEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = previous;
    };
  }, []);
  useLayoutEffect(() => {
    setMobile(false);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname]);
  useEffect(() => {
    if (!mobile) return;
    closeNavigation.current?.focus();
    const breakpoint = window.matchMedia('(max-width: 960px)');
    const handleResize = () => {
      if (!breakpoint.matches) setMobile(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeDrawer();
    };
    breakpoint.addEventListener('change', handleResize);
    window.addEventListener('keydown', handleKey);
    return () => {
      breakpoint.removeEventListener('change', handleResize);
      window.removeEventListener('keydown', handleKey);
    };
  }, [mobile]);
  if (me.isPending) return <Loading />;
  if (me.isError || !me.data) return <Navigate to="/login" replace />;
  const user = me.data.data;
  const member = user.memberships.find((m) => m.workspace.id === workspaceId);
  const section = location.pathname.split('/')[2] ?? '';
  const current = navigation.find(([path]) => path === section)?.[1] ?? 'Overview';
  const workspaceName = member?.workspace.name ?? 'Workspace';
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('');
  return (
    <div className="app-shell workspace-shell">
      {mobile && <div className="workspace-scrim" aria-hidden="true" onClick={closeDrawer} />}
      <aside
        id="workspace-navigation"
        className={`workspace-rail ${mobile ? 'workspace-rail-open' : ''}`}
        role={mobile ? 'dialog' : undefined}
        aria-modal={mobile || undefined}
        aria-label={mobile ? 'Workspace navigation' : undefined}
      >
        <div className="workspace-rail-header">
          <Link
            className="workspace-brand"
            to="/app"
            aria-label="RedirectX overview"
            onClick={() => setMobile(false)}
          >
            <span className="workspace-brand-icon">
              <Link2 size={18} />
            </span>
            <span className="workspace-rail-label">RedirectX</span>
          </Link>
          <Button
            ref={closeNavigation}
            className="workspace-drawer-control"
            variant="ghost"
            size="icon"
            onClick={closeDrawer}
            aria-label="Close navigation"
          >
            <X size={20} />
          </Button>
        </div>
        <div className="workspace-switcher">
          <span className="workspace-monogram" aria-hidden="true">
            {member?.workspace.logoUrl ? (
              <img src={member.workspace.logoUrl} width={26} height={26} alt="" />
            ) : (
              workspaceName.slice(0, 2).toUpperCase()
            )}
          </span>
          <select
            className="workspace-select"
            aria-label="Select workspace"
            value={workspaceId}
            onChange={(event) => setWorkspace(event.target.value)}
          >
            {user.memberships.map(({ workspace }) => (
              <option key={workspace.id} value={workspace.id}>
                {workspace.name}
              </option>
            ))}
          </select>
          <ChevronDown size={14} className="workspace-switcher-chevron" aria-hidden="true" />
        </div>
        <nav className="workspace-nav" aria-label="Main navigation">
          {navigation.map(([path, name, Icon]) => (
            <NavLink key={path} end to={path ? `/app/${path}` : '/app'} onClick={() => setMobile(false)}>
              <Icon size={17} aria-hidden="true" />
              <span>{name}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="workspace-body" inert={mobile}>
        <header className="workspace-topbar">
          <div className="workspace-topbar-context">
            <Button
              ref={openNavigation}
              variant="ghost"
              size="icon"
              className="workspace-drawer-control"
              onClick={() => setMobile(true)}
              aria-controls="workspace-navigation"
              aria-expanded={mobile}
              aria-label="Toggle navigation"
            >
              <Menu size={20} />
            </Button>
            <nav aria-label="Breadcrumb" className="workspace-breadcrumb">
              <span className="workspace-crumb-root">{workspaceName}</span>
              <ChevronRight size={13} aria-hidden="true" />
              <span className="workspace-crumb-current" aria-current="page">
                {current}
              </span>
            </nav>
          </div>
          <div className="workspace-topbar-actions">
            <Dropdown.Root>
              <Dropdown.Trigger asChild>
                <Button
                  variant="ghost"
                  className="workspace-account"
                  aria-label={`Account menu for ${user.name}`}
                >
                  <span className="workspace-avatar" aria-hidden="true">
                    {initials}
                  </span>
                  <ChevronDown size={14} aria-hidden="true" />
                </Button>
              </Dropdown.Trigger>
              <Dropdown.Portal>
                <Dropdown.Content className="menu workspace-account-menu" align="end" sideOffset={8}>
                  <Dropdown.Label className="workspace-account-name">{user.name}</Dropdown.Label>
                  <Dropdown.Item className="menu-item" onSelect={() => nav('/app/settings')}>
                    Account settings
                  </Dropdown.Item>
                  <Dropdown.Item
                    className="menu-item"
                    onSelect={() => {
                      void api.post('/auth/logout').then(() => {
                        window.location.href = '/login';
                      });
                    }}
                  >
                    <LogOut size={16} />
                    Sign out
                  </Dropdown.Item>
                </Dropdown.Content>
              </Dropdown.Portal>
            </Dropdown.Root>
          </div>
        </header>
        <main key={workspaceId} id="main" className="main-content">
          {!user.emailVerified && (
            <div className="workspace-verification">
              <div>
                <Mail size={17} aria-hidden="true" /> Verify your email to start managing links.
              </div>
              <Button size="sm" variant="outline" disabled={resend.isPending} onClick={() => resend.mutate()}>
                {resend.isPending ? 'Sending…' : 'Resend verification'}
              </Button>
            </div>
          )}
          {section === 'settings' || (user.emailVerified && member) ? <Outlet /> : null}
          {user.emailVerified && !user.memberships.length && section !== 'settings' && (
            <Empty
              title="No workspace available"
              description="Accept a workspace invitation to start managing links."
            />
          )}
        </main>
      </div>
    </div>
  );
}
