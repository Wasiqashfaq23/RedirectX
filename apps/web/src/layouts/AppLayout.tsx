import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, Navigate, useNavigate, useLocation, Link } from 'react-router-dom';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import {
  BarChart3,
  Link2,
  QrCode,
  Megaphone,
  FlaskConical,
  Activity,
  CheckSquare,
  Users,
  Globe,
  Shield,
  Code2,
  ScrollText,
  Settings,
  LayoutDashboard,
  Search,
  Bell,
  Menu,
  PanelLeftClose,
  LogOut,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  FileText,
  Inbox,
  Mail,
  PanelLeftOpen,
  X,
  Plus,
} from 'lucide-react';
import { roleRank } from '@scalelink/shared';
import { useDebounced } from '../hooks/debounce';
import { useMe, useData, useAction } from '../hooks/data';
import { useApp } from '../stores/app';
import { api } from '../services/api';
import { Button } from '../components/ui/button';
import { Modal } from '../components/ui/dialog';
import { Loading, SmartForm } from '../components/common';
import type { Row, LinkRecord } from '../types';
import './workspace-shell.css';
const navigationGroups = [
  ['Workspace', [
    ['', 'Overview', LayoutDashboard, 1],
    ['links', 'Links', Link2, 1],
    ['qr-codes', 'QR Codes', QrCode, 1],
    ['campaigns', 'Campaigns', Megaphone, 1],
    ['organization', 'Folders & tags', FolderOpen, 1],
  ]],
  ['Performance', [
    ['analytics', 'Analytics', BarChart3, 1],
    ['reports', 'Reports', FileText, 1],
    ['experiments', 'A/B Experiments', FlaskConical, 1],
    ['health', 'Link Health', Activity, 1],
  ]],
  ['Administration', [
    ['approvals', 'Approvals', CheckSquare, 2],
    ['team', 'Team', Users, 1],
    ['domains', 'Domains', Globe, 1],
    ['security', 'Security', Shield, 3],
    ['developers', 'Developers', Code2, 3],
    ['activity', 'Activity Logs', ScrollText, 3],
    ['settings', 'Settings', Settings, 1],
  ]],
] as const;
const navigation = [...navigationGroups[0][1], ...navigationGroups[1][1], ...navigationGroups[2][1]];

export function AppLayout() {
  const me = useMe();
  const nav = useNavigate();
  const location = useLocation();
  const { workspaceId, setWorkspace, collapsed, toggleSidebar, setTimezone, setTheme } = useApp();
  const [mobile, setMobile] = useState(false);
  const openNavigation = useRef<HTMLButtonElement>(null);
  const closeNavigation = useRef<HTMLButtonElement>(null);
  const closeDrawer = () => {
    setMobile(false);
    requestAnimationFrame(() => openNavigation.current?.focus());
  };
  const [command, setCommand] = useState(false);
  const [search, setSearch] = useState('');
  const [create, setCreate] = useState(false);
  const notifications = useData<Row[]>('/notifications', !!me.data);
  const debouncedSearch = useDebounced(search);
  const results = useData<LinkRecord[]>(
    `/links?search=${encodeURIComponent(debouncedSearch)}&limit=8`,
    search.length > 1 && !!workspaceId,
  );
  const mark = useAction(
    (id: string) => api.patch(`/notifications/${id}`, { read: true }),
    'Notification marked read',
  );
  const markAll = useAction(() => api.post('/notifications/read-all'), 'Notifications marked read');
  const dismiss = useAction(
    (id: string) => api.patch(`/notifications/${id}`, { dismiss: true }),
    'Notification dismissed',
  );
  const resend = useAction(() => api.post('/auth/resend-verification'), 'Verification email requested');
  const newWorkspace = useAction(
    (d: Record<string, unknown>) => api.post('/workspaces', d),
    'Workspace created',
  );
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
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setCommand((v) => !v);
      }
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);
  useEffect(() => setMobile(false), [location.pathname]);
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
  const rank = roleRank[member?.role ?? 'VIEWER'];
  const section = location.pathname.split('/')[2] ?? '';
  const current =
    navigation.find(([path]) => path === section)?.[1] ??
    { admin: 'Platform admin', notifications: 'Notifications' }[section] ??
    'Overview';
  const workspaceName = member?.workspace.name ?? 'Workspace';
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('');
  const unread = notifications.data?.meta?.unread ?? 0;
  return (
    <div className={`app-shell workspace-shell ${collapsed ? 'workspace-shell-condensed' : ''}`}>
      {mobile && <div className="workspace-scrim" aria-hidden="true" onClick={closeDrawer} />}
      <aside
        id="workspace-navigation"
        className={`workspace-rail ${mobile ? 'workspace-rail-open' : ''}`}
        role={mobile ? 'dialog' : undefined}
        aria-modal={mobile || undefined}
        aria-label={mobile ? 'Workspace navigation' : undefined}
      >
        <div className="workspace-rail-header">
          <Link className="workspace-brand" to="/app" aria-label="RedirectX overview" onClick={() => setMobile(false)}>
            <span className="workspace-brand-icon"><Link2 size={18} /></span>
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
            ) : workspaceName.slice(0, 2).toUpperCase()}
          </span>
          <select
            className="workspace-select"
            aria-label="Select workspace"
            value={workspaceId}
            onChange={(event) => setWorkspace(event.target.value)}
          >
            {user.memberships.map(({ workspace }) => (
              <option key={workspace.id} value={workspace.id}>{workspace.name}</option>
            ))}
          </select>
          <ChevronDown size={14} className="workspace-switcher-chevron" aria-hidden="true" />
        </div>
        <nav className="workspace-nav" aria-label="Main navigation">
          {navigationGroups.map(([label, items]) => (
            <div className="workspace-nav-group" key={label} role="group" aria-label={label}>
              <div className="workspace-nav-heading" aria-hidden="true">{label}</div>
              {items.filter((item) => rank >= item[3]).map(([path, name, Icon]) => (
                <NavLink
                  key={path}
                  end={path === ''}
                  to={path === '' ? '/app' : `/app/${path}`}
                  title={name}
                  aria-label={name}
                  onClick={() => setMobile(false)}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span className="workspace-rail-label">{name}</span>
                </NavLink>
              ))}
              {label === 'Administration' && user.platformAdmin && (
                <NavLink to="/app/admin" title="Platform admin" aria-label="Platform admin" onClick={() => setMobile(false)}>
                  <Shield size={17} aria-hidden="true" />
                  <span className="workspace-rail-label">Platform admin</span>
                </NavLink>
              )}
            </div>
          ))}
        </nav>
        <div className="workspace-rail-footer">
          <Button
            variant="ghost"
            onClick={toggleSidebar}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
          >
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            <span className="workspace-rail-label">Collapse sidebar</span>
          </Button>
        </div>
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
              <span className="workspace-crumb-current" aria-current="page">{current}</span>
            </nav>
          </div>
          <div className="workspace-topbar-actions">
            <Button variant="outline" className="workspace-search" aria-label="Search" onClick={() => setCommand(true)}>
              <Search size={16} aria-hidden="true" />
              <span>Search</span>
              <kbd aria-hidden="true">{navigator.platform.includes('Mac') ? '⌘ K' : 'Ctrl K'}</kbd>
            </Button>
            <Dropdown.Root>
              <Dropdown.Trigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="workspace-notification-trigger"
                  aria-label={`Notifications, ${unread} unread`}
                >
                  <Bell size={18} aria-hidden="true" />
                  {unread > 0 && <span className="workspace-unread" aria-hidden="true" />}
                </Button>
              </Dropdown.Trigger>
              <Dropdown.Portal>
                <Dropdown.Content className="menu notification-list workspace-notification-menu" align="end" sideOffset={8}>
                  <div className="notification-item workspace-notification-actions">
                    <Dropdown.Item className="menu-item" asChild>
                      <Link to="/app/notifications">View notification history</Link>
                    </Dropdown.Item>
                    <Dropdown.Item
                      className="menu-item"
                      disabled={unread === 0 || markAll.isPending}
                      onSelect={(event) => {
                        event.preventDefault();
                        markAll.mutate();
                      }}
                    >
                      Mark all read
                    </Dropdown.Item>
                  </div>
                  {notifications.data?.data.length ? (
                    notifications.data.data.map((n) => (
                      <div key={n.id} className="notification-item">
                        <strong>{String(n.title)}</strong>
                        <p className="muted">{String(n.body)}</p>
                        <div className="workspace-notification-actions">
                          {!n.readAt && (
                            <Dropdown.Item
                              className="menu-item"
                              disabled={mark.isPending}
                              onSelect={(event) => {
                                event.preventDefault();
                                mark.mutate(n.id);
                              }}
                            >
                              Mark read
                            </Dropdown.Item>
                          )}
                          <Dropdown.Item
                            className="menu-item"
                            disabled={dismiss.isPending}
                            onSelect={(event) => {
                              event.preventDefault();
                              dismiss.mutate(n.id);
                            }}
                          >
                            Dismiss
                          </Dropdown.Item>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="notification-item muted">You’re all caught up.</p>
                  )}
                </Dropdown.Content>
              </Dropdown.Portal>
            </Dropdown.Root>
            <Dropdown.Root>
              <Dropdown.Trigger asChild>
                <Button variant="ghost" className="workspace-account" aria-label={`Account menu for ${user.name}`}>
                  <span className="workspace-avatar" aria-hidden="true">{initials}</span>
                  <ChevronDown size={14} aria-hidden="true" />
                </Button>
              </Dropdown.Trigger>
              <Dropdown.Portal>
                <Dropdown.Content className="menu workspace-account-menu" align="end" sideOffset={8}>
                  <Dropdown.Label className="workspace-account-name">{user.name}</Dropdown.Label>
                  <Dropdown.Item className="menu-item" onSelect={() => nav('/app/settings')}>
                    Account settings
                  </Dropdown.Item>
                  <Dropdown.Item className="menu-item" onSelect={() => setCreate(true)}>
                    <Plus size={16} />
                    Create workspace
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
              <div><Mail size={17} aria-hidden="true" /> Verify your email to start managing links.</div>
              <Button size="sm" variant="outline" disabled={resend.isPending} onClick={() => resend.mutate()}>
                {resend.isPending ? 'Sending…' : 'Resend verification'}
              </Button>
            </div>
          )}
          {workspaceId ? <Outlet /> : <Loading />}
        </main>
      </div>
      <Modal
        open={command}
        onOpenChange={setCommand}
        title="Search RedirectX"
        description="Search workspace links or navigate to a section."
      >
        <input
          autoFocus
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search links, campaigns, settings…"
          aria-label="Global search"
        />
        <nav className="workspace-search-results" aria-label="Search results">
          {navigation
            .filter((n) => n[1].toLowerCase().includes(search.toLowerCase()) && rank >= n[3])
            .map(([path, label, Icon]) => (
              <Link key={path} onClick={() => setCommand(false)} to={path === '' ? '/app' : `/app/${path}`}>
                <Icon size={16} aria-hidden="true" /> {label}
              </Link>
            ))}
          {'notifications'.includes(search.trim().toLowerCase()) && (
            <Link to="/app/notifications" onClick={() => setCommand(false)}>
              <Inbox size={16} aria-hidden="true" /> Notifications
            </Link>
          )}
          {results.data?.data.map((l) => (
            <Link key={l.id} to={`/app/links/${l.id}`} onClick={() => setCommand(false)}>
              <Link2 size={16} aria-hidden="true" /> {l.title || l.code} <span className="muted">/{l.code}</span>
            </Link>
          ))}
        </nav>
      </Modal>
      <Modal open={create} onOpenChange={setCreate} title="Create workspace">
        <SmartForm
          fields={[
            { name: 'name', label: 'Workspace name', required: true },
            { name: 'slug', label: 'Unique slug', required: true },
            { name: 'description', label: 'Description', type: 'textarea' },
          ]}
          pending={newWorkspace.isPending}
          onSubmit={async (d) => {
            await newWorkspace.mutateAsync(d);
            setCreate(false);
          }}
        />
      </Modal>
    </div>
  );
}
