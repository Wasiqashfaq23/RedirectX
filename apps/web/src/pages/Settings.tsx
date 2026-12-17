import { ManagementNavigation } from './ManagementNavigation';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useMe, useData, useAction } from '../hooks/data';
import { api, download } from '../services/api';
import { useApp } from '../stores/app';
import { PageHeader, SmartForm, Table, Confirm, Loading, ErrorState } from '../components/common';
import { Button } from '../components/ui/button';
import type { Row } from '../types';
export function Settings() {
  const me = useMe();
  const sessions = useData<Row[]>('/auth/sessions');
  const domains = useData<Row[]>('/domains');
  const members = useData<{ members: Row[] }>('/workspaces/current/members');
  const [tab, setTab] = useState('profile');
  const [setup, setSetup] = useState<{ secret: string; uri: string }>();
  const [recovery, setRecovery] = useState<string[]>();
  const client = useQueryClient();
  const { workspaceId, setTheme } = useApp();
  const save = useAction((data: Record<string, unknown>) => api.patch('/account', data), 'Profile saved');
  if (me.isPending) return <Loading />;
  if (me.isError) return <ErrorState error={me.error} />;
  const user = me.data!.data;
  const membership = user.memberships.find((m) => m.workspace.id === workspaceId);
  const workspace = membership?.workspace;
  const canAdmin = ['OWNER', 'ADMIN'].includes(membership?.role ?? '');
  const refresh = async () => {
    await client.invalidateQueries();
    toast.success('Changes saved');
  };
  return (
    <div className="management-page">
      <PageHeader title="Settings" description="Manage your account, security, and workspace preferences." />
      <div className="management-layout">
        <ManagementNavigation
          label="Settings sections"
          sections={[
            'profile',
            'security',
            'sessions',
            'appearance',
            'notifications',
            'privacy',
            ...(canAdmin ? ['workspace'] : []),
          ]}
          current={tab}
          onChange={setTab}
        />
        <div className="management-content">
          {tab === 'profile' && (
            <div className="settings-sections">
              <div className="settings-section">
                <h2>Personal profile</h2>
                {user.avatarUrl && (
                  <img
                    src={user.avatarUrl}
                    alt="Your profile"
                    width={72}
                    height={72}
                    style={{ borderRadius: '50%' }}
                  />
                )}
                <label>
                  Profile picture
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      if (f.size > 200000 || !['image/png', 'image/jpeg', 'image/webp'].includes(f.type)) {
                        toast.error('Use a PNG, JPEG or WebP smaller than 200 KB');
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => save.mutate({ avatarUrl: reader.result });
                      reader.readAsDataURL(f);
                    }}
                  />
                </label>
                <SmartForm
                  fields={[{ name: 'name', label: 'Name', required: true }]}
                  initial={{ name: user.name }}
                  onSubmit={(d) => save.mutateAsync(d)}
                  pending={save.isPending}
                />
              </div>
              <div className="settings-section">
                <h2>Change email</h2>
                <p className="muted">Current email: {user.email}. Your new address must be verified.</p>
                <SmartForm
                  fields={[
                    { name: 'email', label: 'New email', type: 'email', required: true },
                    { name: 'password', label: 'Current password', type: 'password', required: true },
                  ]}
                  onSubmit={async (d) => {
                    await api.post('/account/email', d);
                    toast.success('Verification email sent');
                  }}
                />
              </div>
            </div>
          )}
          {tab === 'security' && (
            <div className="settings-sections">
              <div className="settings-section">
                <h2>Change password</h2>
                <SmartForm
                  fields={[
                    { name: 'currentPassword', label: 'Current password', type: 'password', required: true },
                    { name: 'password', label: 'New password', type: 'password', required: true },
                    { name: 'code', label: 'Two-factor code (if enabled)' },
                  ]}
                  onSubmit={async (d) => {
                    await api.post('/account/password', d);
                    await refresh();
                  }}
                />
              </div>
              <div className="settings-section">
                <h2>Two-factor authentication</h2>
                <p className="muted">
                  {user.twoFactorEnabled
                    ? 'Enabled. Keep recovery codes in a secure location.'
                    : 'Add an authenticator app to protect your account.'}
                </p>
                {!user.twoFactorEnabled && !setup && (
                  <SmartForm
                    fields={[
                      { name: 'password', label: 'Current password', type: 'password', required: true },
                    ]}
                    label="Set up authenticator"
                    onSubmit={async (d) =>
                      setSetup((await api.post<{ secret: string; uri: string }>('/auth/2fa/setup', d)).data)
                    }
                  />
                )}{' '}
                {setup && !user.twoFactorEnabled && (
                  <>
                    <p>Add this secret to your authenticator app. It is only displayed during enrollment.</p>
                    <pre className="code">{setup.secret}</pre>
                    <a href={setup.uri}>Open authenticator</a>
                    <SmartForm
                      fields={[{ name: 'code', label: 'Six-digit code', required: true }]}
                      label="Enable two-factor authentication"
                      onSubmit={async (d) => {
                        const result = await api.post<{ recoveryCodes: string[] }>('/auth/2fa/enable', d);
                        setRecovery(result.data.recoveryCodes);
                        setSetup(undefined);
                        await refresh();
                      }}
                    />
                  </>
                )}
                {recovery && (
                  <>
                    <div className="notice">Save these recovery codes now. They are shown only once.</div>
                    <pre className="code">{recovery.join('\n')}</pre>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setRecovery(undefined);
                      }}
                    >
                      I saved my codes
                    </Button>
                  </>
                )}
                {user.twoFactorEnabled && (
                  <SmartForm
                    fields={[
                      { name: 'password', label: 'Current password', type: 'password', required: true },
                      { name: 'code', label: 'Authenticator or recovery code', required: true },
                    ]}
                    label="Disable two-factor authentication"
                    onSubmit={async (d) => {
                      await api.post('/auth/2fa/disable', d);
                      await refresh();
                    }}
                  />
                )}
              </div>
            </div>
          )}
          {tab === 'sessions' && (
            <>
              <Table
                rows={sessions.data?.data ?? []}
                columns={[
                  { key: 'userAgent', label: 'Browser / device' },
                  { key: 'createdAt', label: 'Signed in' },
                  { key: 'lastSeenAt', label: 'Last active' },
                  { key: 'expiresAt', label: 'Expires' },
                ]}
                actions={(s) => (
                  <Confirm
                    title="Revoke session?"
                    description={
                      s.id === user.sessionId
                        ? 'This is your current session. You will be signed out.'
                        : 'The selected device will be signed out.'
                    }
                    onConfirm={async () => {
                      await api.delete(`/auth/sessions/${s.id}`);
                      if (s.id === user.sessionId) window.location.href = '/login';
                      else await sessions.refetch();
                    }}
                  >
                    Revoke
                  </Confirm>
                )}
              />
              <div className="section-gap">
                <Confirm
                  title="Sign out on all devices?"
                  description="This includes the current session."
                  onConfirm={async () => {
                    await api.post('/auth/logout-all');
                    window.location.href = '/login';
                  }}
                >
                  Sign out everywhere
                </Confirm>
              </div>
            </>
          )}
          {tab === 'appearance' && (
            <div className="settings-section">
              <SmartForm
                fields={[
                  {
                    name: 'theme',
                    label: 'Theme',
                    type: 'select',
                    required: true,
                    options: ['light', 'dark', 'system'].map((t) => ({ value: t, label: t })),
                  },
                  {
                    name: 'timezone',
                    label: 'Time zone',
                    required: true,
                    hint: 'IANA time zone, for example Asia/Karachi or Europe/London.',
                  },
                ]}
                initial={user.preference}
                onSubmit={async (d) => {
                  await api.put('/account/preferences', { ...user.preference, ...d });
                  setTheme(d.theme as 'light' | 'dark' | 'system');
                  await refresh();
                }}
              />
            </div>
          )}
          {tab === 'notifications' && (
            <div className="settings-section">
              <SmartForm
                fields={[
                  {
                    name: 'emailNotifications',
                    label: 'Send optional email notifications',
                    type: 'checkbox',
                  },
                  ...['links', 'health', 'team', 'approvals', 'security', 'developers', 'campaigns'].map(
                    (c) => ({
                      name: c,
                      label: `${c[0].toUpperCase() + c.slice(1)} notifications`,
                      type: 'checkbox' as const,
                    }),
                  ),
                ]}
                initial={{
                  emailNotifications: user.preference?.emailNotifications ?? true,
                  ...Object.fromEntries(
                    ['links', 'health', 'team', 'approvals', 'security', 'developers', 'campaigns'].map(
                      (c) => [c, user.preference?.categories[c] !== false],
                    ),
                  ),
                }}
                onSubmit={async (d) => {
                  const { emailNotifications, ...categories } = d;
                  await api.put('/account/preferences', {
                    ...user.preference,
                    emailNotifications,
                    categories,
                  });
                  await refresh();
                }}
              />
            </div>
          )}
          {tab === 'privacy' && (
            <div className="settings-sections">
              <div className="settings-section">
                <h2>Personal data export</h2>
                <p className="muted">
                  Export your profile, memberships, preferences, notifications, and account security events.
                  Workspace links can be exported from Links.
                </p>
                <Button
                  variant="outline"
                  onClick={() =>
                    void download('/account/export', 'scalelink-account.json').catch((e) =>
                      toast.error(e.message),
                    )
                  }
                >
                  Download personal data
                </Button>
              </div>
              <div className="settings-section settings-section-danger">
                <h2>Delete account</h2>
                <p className="muted">
                  Transfer ownership of organizations first. Deleting your account removes personal workspaces
                  and their data.
                </p>
                <SmartForm
                  fields={[
                    { name: 'confirmation', label: 'Type DELETE MY ACCOUNT', required: true },
                    { name: 'password', label: 'Current password', type: 'password', required: true },
                    { name: 'code', label: 'Authenticator code if enabled' },
                  ]}
                  label="Delete my account"
                  onSubmit={async (d) => {
                    await api.delete('/account', d);
                    window.location.href = '/';
                  }}
                />
              </div>
            </div>
          )}
          {tab === 'workspace' && workspace && (
            <div className="settings-sections">
              <div>
                <div className="settings-section">
                  <h2>General workspace settings</h2>
                  <SmartForm
                    fields={[
                      { name: 'name', label: 'Name', required: true },
                      { name: 'slug', label: 'Slug', required: true },
                      { name: 'description', label: 'Description', type: 'textarea' },
                      { name: 'logoUrl', label: 'Logo URL', type: 'url' },
                    ]}
                    initial={workspace}
                    onSubmit={async (d) => {
                      await api.patch('/workspaces/current', { ...d, logoUrl: d.logoUrl || null });
                      await refresh();
                    }}
                  />
                </div>
                <div className="settings-section">
                  <h2>Security and default links</h2>
                  <SmartForm
                    fields={[
                      { name: 'requireApproval', label: 'Require link approval', type: 'checkbox' },
                      {
                        name: 'retentionDays',
                        label: 'Analytics retention (days)',
                        type: 'number',
                        min: 7,
                        max: 730,
                        required: true,
                      },
                      {
                        name: 'defaultDomainId',
                        label: 'Default domain',
                        type: 'select',
                        nullable: true,
                        options: domains.data?.data
                          .filter((d) => !!d.verifiedAt)
                          .map((d) => ({ value: d.id, label: String(d.hostname) })),
                      },
                      {
                        name: 'defaultExpiryDays',
                        label: 'Default expiration (days)',
                        type: 'number',
                        min: 1,
                      },
                      { name: 'prohibitedDomains', label: 'Prohibited domains', type: 'list' },
                      { name: 'allowedCountries', label: 'Allowed countries', type: 'list' },
                      { name: 'blockedCountries', label: 'Blocked countries', type: 'list' },
                      { name: 'ipAllowlist', label: 'IP allowlist / CIDR ranges', type: 'list' },
                      { name: 'ipBlocklist', label: 'IP blocklist / CIDR ranges', type: 'list' },
                    ]}
                    initial={workspace.settings}
                    onSubmit={async (d) => {
                      await api.put('/workspaces/current/settings', {
                        ...d,
                        defaultDomainId: d.defaultDomainId || null,
                        defaultExpiryDays: d.defaultExpiryDays ?? null,
                      });
                      await refresh();
                    }}
                  />
                </div>
              </div>
              <div className="settings-section">
                <h2>Workspace ownership</h2>
                {membership?.role === 'OWNER' ? (
                  <>
                    <SmartForm
                      fields={[
                        {
                          name: 'userId',
                          label: 'New owner',
                          type: 'select',
                          required: true,
                          options: members.data?.data.members
                            .filter((m) => m.userId !== user.id)
                            .map((m) => ({
                              value: String(m.userId),
                              label: String((m.user as { name: string }).name),
                            })),
                        },
                      ]}
                      label="Transfer ownership"
                      onSubmit={async (d) => {
                        await api.post('/workspaces/current/transfer', d);
                        await refresh();
                      }}
                    />
                    <hr className="section-gap" />
                    <SmartForm
                      fields={[{ name: 'confirmation', label: 'Type DELETE WORKSPACE', required: true }]}
                      label="Delete workspace permanently"
                      onSubmit={async (d) => {
                        await api.delete('/workspaces/current', d);
                        useApp.getState().setWorkspace('');
                        await refresh();
                      }}
                    />
                  </>
                ) : (
                  <Confirm
                    title="Leave workspace?"
                    description="An administrator must invite you again to regain access."
                    onConfirm={async () => {
                      await api.post('/workspaces/current/leave');
                      useApp.getState().setWorkspace('');
                      await refresh();
                    }}
                  >
                    Leave workspace
                  </Confirm>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
