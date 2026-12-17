import { ManagementNavigation } from './ManagementNavigation';
import { useState } from 'react';
import { useData, useMe, useAction } from '../hooks/data';
import { api } from '../services/api';
import { PageHeader, Table, Loading, ErrorState, SmartForm } from '../components/common';
import { Button } from '../components/ui/button';
import { Modal } from '../components/ui/dialog';
import { ResourceManager } from '../components/ResourceManager';
import type { Row } from '../types';
export function Admin() {
  const me = useMe();
  const [tab, setTab] = useState('overview');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const query = useData<unknown>(
    `/admin/${tab}?page=${page}&search=${encodeURIComponent(search)}`,
    !!me.data?.data.platformAdmin,
  );
  const [selected, setSelected] = useState<Row>();
  const action = useAction(
    (data: Record<string, unknown>) =>
      tab === 'links'
        ? api.post(`/admin/links/${selected!.id}/moderate`, data)
        : api.patch(`/admin/${tab}/${selected!.id}`, data),
    'Administrative action recorded',
  );
  const retry = useAction((id: string) => api.post(`/admin/jobs/${id}/retry`), 'Job retry queued');
  if (!me.data?.data.platformAdmin)
    return <ErrorState error={new Error('Platform administrator access required')} />;
  const rows = Array.isArray(query.data?.data) ? (query.data.data as Row[]) : [];
  const columns: Record<string, { key: string; label: string }[]> = {
    jobs: [
      { key: 'name', label: 'Processor' },
      { key: 'attempts', label: 'Attempts' },
      { key: 'failedReason', label: 'Failure' },
    ],
    users: [
      { key: 'email', label: 'Email' },
      { key: 'name', label: 'Name' },
      { key: 'suspendedAt', label: 'Suspended' },
      { key: 'suspensionReason', label: 'Reason' },
    ],
    workspaces: [
      { key: 'name', label: 'Name' },
      { key: 'slug', label: 'Slug' },
      { key: 'ownerId', label: 'Owner' },
      { key: 'suspendedAt', label: 'Suspended' },
    ],
    links: [
      { key: 'title', label: 'Title' },
      { key: 'code', label: 'Code' },
      { key: 'destination', label: 'Destination' },
      { key: 'status', label: 'Status' },
    ],
    abuse: [
      { key: 'reason', label: 'Reason' },
      { key: 'details', label: 'Details' },
      { key: 'status', label: 'Status' },
    ],
    domains: [
      { key: 'hostname', label: 'Domain' },
      { key: 'workspaceId', label: 'Workspace' },
      { key: 'verifiedAt', label: 'Verified' },
      { key: 'tlsStatus', label: 'TLS' },
    ],
    'security-events': [
      { key: 'type', label: 'Type' },
      { key: 'detail', label: 'Detail' },
      { key: 'createdAt', label: 'Date' },
    ],
    'audit-logs': [
      { key: 'workspaceId', label: 'Workspace' },
      { key: 'actorId', label: 'Actor' },
      { key: 'action', label: 'Action' },
      { key: 'createdAt', label: 'Date' },
    ],
  };
  return (
    <div className="management-page">
      <PageHeader
        title="Platform administration"
        description="Platform-wide actions are separate from workspace administration."
      />
      <div className="management-layout">
        <ManagementNavigation
          label="Administration sections"
          sections={[
            'overview',
            'users',
            'workspaces',
            'links',
            'abuse',
            'domains',
            'blocked-domains',
            'security-events',
            'audit-logs',
            'jobs',
            'settings',
          ]}
          current={tab}
          onChange={(section) => {
            setTab(section);
            setPage(1);
          }}
        />
        <div className="management-content">
          {tab === 'blocked-domains' ? (
            <ResourceManager
              title="Blocked domains"
              nested
              description="Block exact domains and their subdomains on redirects."
              path="/admin/blocked-domains"
              allowEdit={false}
              fields={[
                { name: 'hostname', label: 'Hostname', required: true },
                { name: 'reason', label: 'Reason', type: 'textarea', required: true },
              ]}
              columns={[
                { key: 'hostname', label: 'Hostname' },
                { key: 'reason', label: 'Reason' },
              ]}
            />
          ) : query.isPending ? (
            <Loading />
          ) : query.isError ? (
            <ErrorState error={query.error} />
          ) : tab === 'overview' ? (
            <div className="management-metrics">
              {Object.entries((query.data?.data as Record<string, number>) ?? {}).map(([k, v]) => (
                <div className="stat" key={k}>
                  <span className="stat-label">{k}</span>
                  <strong className="stat-value">{v.toLocaleString()}</strong>
                </div>
              ))}
            </div>
          ) : tab === 'settings' ? (
            <div className="card">
              <SmartForm
                fields={[
                  { name: 'registrationEnabled', label: 'Allow registration', type: 'checkbox' },
                  ...['authRateLimit', 'creationRateLimit', 'apiRateLimit'].map((name) => ({
                    name,
                    label: name,
                    type: 'number' as const,
                    min: 1,
                    required: true,
                  })),
                ]}
                initial={query.data?.data as Record<string, unknown>}
                onSubmit={(d) => api.patch('/admin/settings', d)}
              />
            </div>
          ) : (
            <>
              <input
                aria-label="Search platform resources"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search…"
              />
              <Table
                rows={rows}
                columns={columns[tab] ?? []}
                actions={
                  tab === 'jobs'
                    ? (r) => (
                        <Button size="sm" variant="outline" onClick={() => retry.mutate(r.id)}>
                          Retry
                        </Button>
                      )
                    : ['users', 'workspaces', 'links', 'abuse'].includes(tab)
                      ? (r) => (
                          <Button variant="outline" size="sm" onClick={() => setSelected(r)}>
                            Manage
                          </Button>
                        )
                      : undefined
                }
              />
              <div className="pagination">
                <Button disabled={page === 1} variant="outline" onClick={() => setPage((p) => p - 1)}>
                  Previous
                </Button>
                <span>Page {page}</span>
                <Button disabled={rows.length < 25} variant="outline" onClick={() => setPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            </>
          )}
          <Modal
            open={!!selected}
            onOpenChange={(v) => {
              if (!v) setSelected(undefined);
            }}
            title={`Manage ${tab}`}
          >
            <SmartForm
              fields={
                tab === 'links'
                  ? [
                      {
                        name: 'action',
                        label: 'Action',
                        type: 'select',
                        required: true,
                        options: [
                          { value: 'QUARANTINE', label: 'Quarantine' },
                          { value: 'RESTORE', label: 'Restore to draft' },
                        ],
                      },
                      { name: 'reason', label: 'Reason', type: 'textarea', required: true },
                    ]
                  : tab === 'abuse'
                    ? [
                        {
                          name: 'status',
                          label: 'Status',
                          type: 'select',
                          required: true,
                          options: ['OPEN', 'RESOLVED', 'DISMISSED'].map((v) => ({ value: v, label: v })),
                        },
                      ]
                    : [
                        { name: 'suspended', label: 'Suspend access', type: 'checkbox' },
                        { name: 'reason', label: 'Reason', type: 'textarea', required: true },
                      ]
              }
              initial={{ suspended: !!selected?.suspendedAt, status: selected?.status }}
              pending={action.isPending}
              onSubmit={async (d) => {
                await action.mutateAsync(d);
                setSelected(undefined);
              }}
            />
          </Modal>
        </div>
      </div>
    </div>
  );
}
