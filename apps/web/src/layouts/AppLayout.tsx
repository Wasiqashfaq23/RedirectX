import { useEffect, useState } from 'react';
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
const navigation = [
  ['', 'Overview', LayoutDashboard, 1],
  ['links', 'Links', Link2, 1],
  ['qr-codes', 'QR Codes', QrCode, 1],
  ['campaigns', 'Campaigns', Megaphone, 1],
  ['analytics', 'Analytics', BarChart3, 1],
  ['experiments', 'A/B Experiments', FlaskConical, 1],
  ['health', 'Link Health', Activity, 1],
  ['approvals', 'Approvals', CheckSquare, 2],
  ['team', 'Team', Users, 1],
  ['domains', 'Domains', Globe, 1],
  ['security', 'Security', Shield, 3],
  ['developers', 'Developers', Code2, 3],
  ['activity', 'Activity Logs', ScrollText, 3],
  ['settings', 'Settings', Settings, 1],
] as const;
export function AppLayout() {
  const me = useMe();
  const nav = useNavigate();
  const location = useLocation();
  const { workspaceId, setWorkspace, collapsed, toggleSidebar, setTimezone, setTheme } = useApp();
  const [mobile, setMobile] = useState(false);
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
  if (me.isPending) return <Loading />;
  if (me.isError || !me.data) return <Navigate to="/login" replace />;
  const user = me.data.data;
  const member = user.memberships.find((m) => m.workspace.id === workspaceId);
  const rank = roleRank[member?.role ?? 'VIEWER'];
  const section = location.pathname.split('/')[2];
  const current =
    navigation.find((n) => n[0] === section)?.[1] ??
    {
      admin: 'Platform admin',
      reports: 'Reports',
      notifications: 'Notifications',
      organization: 'Folders & tags',
    }[section ?? ''] ??
    'Overview';
  return (
    <div className={`app-shell ${collapsed ? 'collapsed' : ''}`}>
      <aside className={`sidebar ${mobile ? '' : 'mobile-hidden'}`}>
        <Button
          className="mobile-toggle"
          variant="ghost"
          onClick={() => setMobile(false)}
          aria-label="Close navigation"
        >
          Close navigation
        </Button>
        <Link className="brand" to="/app">
          <span className="brand-icon">
            <Link2 size={21} />
          </span>
          {!collapsed && 'RedirectX'}
        </Link>
        {!collapsed && (
          <>
            <small className="sidebar-label">WORKSPACE</small>
            {member?.workspace.logoUrl && (
              <img
                src={member.workspace.logoUrl}
                width={36}
                height={36}
                alt="Workspace logo"
                style={{ borderRadius: 6, marginBottom: 8 }}
              />
            )}
            <select
              className="workspace-select"
              aria-label="Select workspace"
              value={workspaceId}
              onChange={(e) => setWorkspace(e.target.value)}
            >
              {user.memberships.map((m) => (
                <option key={m.workspace.id} value={m.workspace.id}>
                  {m.workspace.name}
                </option>
              ))}
            </select>
            <small className="sidebar-label">MANAGE</small>
          </>
        )}
        <nav aria-label="Main navigation">
          {navigation
            .filter((n) => rank >= n[3])
            .map(([path, label, Icon]) => (
              <NavLink key={path} end={path === ''} to={`/app/${path}`} title={label}>
                <Icon size={18} />
                {!collapsed && label}
              </NavLink>
            ))}
          {user.platformAdmin && (
            <NavLink to="/app/admin">
              <Shield size={18} />
              {!collapsed && 'Platform admin'}
            </NavLink>
          )}
        </nav>
        <div className="sidebar-bottom">
          <Button
            variant="ghost"
            onClick={toggleSidebar}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
          >
            <PanelLeftClose size={18} />
            {!collapsed && 'Collapse sidebar'}
          </Button>
        </div>
      </aside>
      <div>
        <header className="topbar">
          <div className="actions">
            <Button
              variant="ghost"
              className="mobile-toggle"
              onClick={() => {
                if (collapsed) toggleSidebar();
                setMobile((v) => !v);
              }}
              aria-expanded={mobile}
              aria-label="Toggle navigation"
            >
              <Menu size={20} />
            </Button>
            <nav aria-label="Breadcrumb" className="breadcrumb">
              <span className="muted breadcrumb-root">
                Workspace <span aria-hidden="true">/</span>
              </span>
              <span aria-current="page">{current}</span>
            </nav>
          </div>
          <div className="actions">
            <Button variant="ghost" className="search-trigger" onClick={() => setCommand(true)}>
              <Search size={17} /> Search <kbd>⌘ K</kbd>
            </Button>
            <Button
              variant="ghost"
              className="search-icon"
              aria-label="Search"
              onClick={() => setCommand(true)}
            >
              <Search size={18} />
            </Button>
            <Dropdown.Root>
              <Dropdown.Trigger asChild>
                <Button
                  variant="ghost"
                  aria-label={`Notifications, ${notifications.data?.meta?.unread ?? 0} unread`}
                >
                  <Bell size={19} />
                  {!!notifications.data?.meta?.unread && (
                    <span className="badge">{notifications.data.meta.unread}</span>
                  )}
                </Button>
              </Dropdown.Trigger>
              <Dropdown.Portal>
                <Dropdown.Content className="menu notification-list" align="end">
                  <div className="notification-item">
                    <Link to="/app/notifications">
                      <strong>Notifications · view history</strong>
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        await api.post('/notifications/read-all');
                        await notifications.refetch();
                      }}
                    >
                      Mark all read
                    </Button>
                  </div>
                  {notifications.data?.data.length ? (
                    notifications.data.data.map((n) => (
                      <div key={n.id} className="notification-item">
                        <strong>{String(n.title)}</strong>
                        <p className="muted">{String(n.body)}</p>
                        {!n.readAt && (
                          <Button variant="ghost" size="sm" onClick={() => mark.mutate(n.id)}>
                            Mark read
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={async () => {
                            await api.patch(`/notifications/${n.id}`, { dismiss: true });
                            await notifications.refetch();
                          }}
                        >
                          Dismiss
                        </Button>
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
                <Button variant="outline">
                  {user.name.split(' ')[0]}
                  <ChevronDown size={14} />
                </Button>
              </Dropdown.Trigger>
              <Dropdown.Portal>
                <Dropdown.Content className="menu" align="end">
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
            <div className="notice">
              Verify your email to start managing links.{' '}
              <Button size="sm" variant="outline" onClick={() => void api.post('/auth/resend-verification')}>
                Resend verification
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
        <nav className="form">
          {navigation
            .filter((n) => n[1].toLowerCase().includes(search.toLowerCase()) && rank >= n[3])
            .map(([path, label]) => (
              <Link key={path} onClick={() => setCommand(false)} to={`/app/${path}`}>
                {label}
              </Link>
            ))}
          {results.data?.data.map((l) => (
            <Link key={l.id} to={`/app/links/${l.id}`} onClick={() => setCommand(false)}>
              {l.title || l.code} <span className="muted">/{l.code}</span>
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
