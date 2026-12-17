import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Search } from 'lucide-react';
import { CampaignComparison } from '../features/CampaignComparison';
import { ResourceManager } from '../components/ResourceManager';
import {
  PageHeader,
  Loading,
  ErrorState,
  Table,
  Badge,
  SmartForm,
  type Field,
  Confirm,
} from '../components/common';
import { Button } from '../components/ui/button';
import { Modal } from '../components/ui/dialog';
import { useData, useAction } from '../hooks/data';
import { api, download } from '../services/api';
import { withUtm } from '@scalelink/shared';
import type { Row } from '../types';
import './management.css';
const text = (name: string, label: string, required = false): Field => ({ name, label, required });
export function Organization() {
  const folders = useData<Row[]>('/folders');
  return (
    <div className="management-page">
      <PageHeader title="Organization" description="Organize and label links across your workspace." />
      <ResourceManager
        title="Folders"
        nested
        description="Organize links into nested folders."
        path="/folders"
        fields={[
          text('name', 'Folder name', true),
          {
            name: 'parentId',
            label: 'Parent folder',
            type: 'select',
            nullable: true,
            options: folders.data?.data.map((f) => ({ value: f.id, label: String(f.name) })),
          },
        ]}
        columns={[
          { key: 'name', label: 'Name' },
          { key: 'parentId', label: 'Parent' },
        ]}
      />
      <section className="organization-tags" aria-label="Tags">
        <ResourceManager
          title="Tags"
          nested
          description="Use consistent labels across your workspace."
          path="/tags"
          fields={[
            text('name', 'Name', true),
            { name: 'color', label: 'Color', type: 'color', required: true },
          ]}
          columns={[
            { key: 'name', label: 'Tag' },
            {
              key: 'color',
              label: 'Color',
              render: (r) => (
                <span className="tag-swatch">
                  <span aria-hidden="true" style={{ backgroundColor: String(r.color) }} />
                  {String(r.color)}
                </span>
              ),
            },
          ]}
        />
      </section>
    </div>
  );
}
export function Campaigns() {
  const links = useData<Row[]>('/links?limit=100');
  const [assignment, setAssignment] = useState<Row>();
  const action = useAction(({ id, data }: { id: string; data: unknown }) =>
    api.patch(`/campaigns/${id}`, data),
  );
  const duplicate = useAction((id: string) => api.post(`/campaigns/${id}/duplicate`), 'Campaign duplicated');
  const [goal, setGoal] = useState<Row>();
  return (
    <div className="management-page">
      <ResourceManager
        title="Campaigns"
        description="Connect links, QR codes, and goals around a shared objective."
        path="/campaigns"
        fields={[
          text('name', 'Campaign name', true),
          { name: 'description', label: 'Description', type: 'textarea' },
          { name: 'objective', label: 'Objective', type: 'textarea' },
          {
            name: 'status',
            label: 'Status',
            type: 'select',
            required: true,
            options: ['DRAFT', 'SCHEDULED', 'ACTIVE', 'PAUSED', 'COMPLETED', 'ARCHIVED'].map((s) => ({
              value: s,
              label: s,
            })),
          },
          { name: 'startsAt', label: 'Start', type: 'datetime-local' },
          { name: 'endsAt', label: 'End', type: 'datetime-local' },
          { name: 'tags', label: 'Tags', type: 'list' },
        ]}
        columns={[
          { key: 'name', label: 'Campaign' },
          { key: 'status', label: 'Status', render: (r) => <Badge>{String(r.status)}</Badge> },
          { key: 'objective', label: 'Objective' },
          { key: 'startsAt', label: 'Starts' },
          { key: 'endsAt', label: 'Ends' },
        ]}
        actions={(r) => (
          <>
            <Button size="sm" asChild variant="outline">
              <Link to={`/app/analytics?campaignId=${r.id}`}>Analytics</Link>
            </Button>
            <Button size="sm" asChild variant="ghost">
              <Link to={`/app/links?campaignId=${r.id}`}>Links</Link>
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setAssignment(r)}>
              Assign links
            </Button>
            <Button size="sm" asChild variant="ghost">
              <Link to={`/app/qr-codes?campaignId=${r.id}`}>QR codes</Link>
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setGoal(r)}>
              Goals
            </Button>
            <Button size="sm" variant="ghost" onClick={() => duplicate.mutate(r.id)}>
              Duplicate
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => action.mutate({ id: r.id, data: { status: 'ARCHIVED' } })}
            >
              Archive
            </Button>
          </>
        )}
      />
      <section className="campaign-tools" aria-label="Campaign tools">
        <CampaignComparison />
        <UTMBuilder />
      </section>
      <Modal
        open={!!assignment}
        onOpenChange={(v) => {
          if (!v) setAssignment(undefined);
        }}
        title="Assign campaign links"
        description="QR codes inherit the campaign of their managed link. Selecting a link moves it from any previous campaign."
      >
        <SmartForm
          fields={[
            {
              name: 'linkIds',
              label: 'Links',
              type: 'multiselect',
              required: true,
              options: links.data?.data.map((l) => ({ value: l.id, label: String(l.title || l.code) })),
            },
          ]}
          onSubmit={async (d) => {
            await api.put(`/campaigns/${assignment!.id}/links`, d);
            setAssignment(undefined);
          }}
        />
      </Modal>
      <Modal
        open={!!goal}
        onOpenChange={(v) => {
          if (!v) setGoal(undefined);
        }}
        title="Campaign conversion goals"
      >
        <SmartForm
          fields={[{ name: 'goals', label: 'Goals (JSON array of name and target)', type: 'json' }]}
          initial={{ goals: goal?.goals ?? [] }}
          onSubmit={(d) => api.put(`/campaigns/${goal!.id}/goals`, d)}
        />
        {goal && <GoalProgress id={goal.id} />}
      </Modal>
    </div>
  );
}
export function UTMBuilder() {
  const [result, setResult] = useState('');
  const nav = useNavigate();
  return (
    <div className="card campaign-builder">
      <h2>UTM builder</h2>
      <p className="muted">Existing query parameters and URL fragments are preserved.</p>
      <SmartForm
        fields={[
          { name: 'destination', label: 'Destination URL', type: 'url', required: true },
          ...['source', 'medium', 'campaign', 'term', 'content'].map((k) => text(`utm_${k}`, `UTM ${k}`)),
        ]}
        label="Build URL"
        onSubmit={(d) => {
          const url = new URL(String(d.destination));
          if (!['http:', 'https:'].includes(url.protocol)) throw new Error('HTTP and HTTPS URLs only');
          setResult(
            withUtm(
              url.toString(),
              Object.fromEntries(
                Object.entries(d)
                  .filter(([k, v]) => k.startsWith('utm_') && v)
                  .map(([k, v]) => [k, String(v)]),
              ),
            ),
          );
        }}
      />
      {result && (
        <>
          <pre className="code">{result}</pre>
          <div className="actions">
            <Button
              variant="outline"
              onClick={() => void navigator.clipboard.writeText(result).then(() => toast.success('Copied'))}
            >
              Copy URL
            </Button>
            <Button onClick={() => nav(`/app/links?create=1&destination=${encodeURIComponent(result)}`)}>
              Create short link
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
export function Domains() {
  const config = useData<{ platformDomain: string }>('/config');
  const verify = useAction(
    (id: string) => api.post<{ success: boolean; detail: string }>(`/domains/${id}/verify`),
    'DNS verification completed',
  );
  const [selected, setSelected] = useState<Row>();
  return (
    <div className="management-page">
      <ResourceManager
        title="Domains"
        description="Use verified custom domains for branded short links. DNS and TLS provisioning remain your hosting responsibility."
        path="/domains"
        fields={[
          text('hostname', 'Domain or subdomain', true),
          {
            name: 'verificationMethod',
            label: 'Verification method',
            type: 'select',
            required: true,
            options: [
              { value: 'TXT', label: 'TXT record' },
              { value: 'CNAME', label: 'Unique CNAME target' },
            ],
          },
        ]}
        allowEdit={false}
        allowDelete={false}
        columns={[
          { key: 'hostname', label: 'Domain' },
          {
            key: 'verifiedAt',
            label: 'Ownership',
            render: (r) => <Badge>{r.verifiedAt ? 'VERIFIED' : 'PENDING'}</Badge>,
          },
          { key: 'tlsStatus', label: 'TLS status' },
        ]}
        actions={(r) => (
          <>
            <Button variant="outline" size="sm" asChild>
              <Link to={`/app/links?domainId=${r.id}`}>Links</Link>
            </Button>
            {!r.platform && (
              <>
                <Button variant="outline" size="sm" onClick={() => setSelected(r)}>
                  Setup & settings
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    const result = await verify.mutateAsync(r.id);
                    toast.info((result as { data: { detail: string } }).data.detail);
                  }}
                >
                  Verify DNS
                </Button>
                <Confirm
                  title="Remove domain?"
                  description="Associated links must be removed first."
                  onConfirm={() => api.delete(`/domains/${r.id}`).then(() => verify.reset())}
                >
                  Remove
                </Confirm>
              </>
            )}
          </>
        )}
      />
      <Modal
        open={!!selected}
        onOpenChange={(v) => {
          if (!v) setSelected(undefined);
        }}
        title="Domain setup"
      >
        <p>Add this record at your DNS provider:</p>
        <pre className="code">
          {selected?.verificationMethod === 'TXT'
            ? `Type: TXT\nName: _scalelink.${selected?.hostname}\nValue: scalelink-verification=${selected?.verificationToken}`
            : `Type: CNAME\nName: ${selected?.hostname}\nValue: ${String(selected?.verificationToken).toLowerCase()}.verify.${config.data?.data.platformDomain}`}
        </pre>
        <p className="muted">
          Your deployment administrator must route the hostname to the API and provision HTTPS. Verification
          alone does not provision DNS or certificates.
        </p>
        <SmartForm
          fields={[
            { name: 'fallbackUrl', label: 'Domain fallback URL', type: 'url' },
            { name: 'errorMessage', label: 'Visitor error message', type: 'textarea' },
          ]}
          initial={selected}
          onSubmit={(d) =>
            api.patch(`/domains/${selected!.id}`, { ...d, fallbackUrl: d.fallbackUrl || null })
          }
        />
      </Modal>
    </div>
  );
}
export function Health() {
  const query = useData<Row[]>('/health');
  const check = useAction((id: string) => api.post(`/links/${id}/check`), 'Health check queued');
  const monitor = useAction(
    ({ id, enabled }: { id: string; enabled: boolean }) =>
      api.put(`/links/${id}/monitoring`, { enabled, intervalMinutes: 60 }),
    'Monitoring updated',
  );
  return (
    <div className="management-page">
      <PageHeader
        title="Link Health"
        description="Scheduled destination checks use DNS-pinned, bounded public HTTP requests."
      />
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorState error={query.error} />
      ) : (
        <Table
          rows={query.data?.data ?? []}
          columns={[
            {
              key: 'title',
              label: 'Link',
              render: (r) => <Link to={`/app/links/${r.id}`}>{String(r.title || r.code)}</Link>,
            },
            { key: 'destination', label: 'Destination' },
            { key: 'healthStatus', label: 'Health', render: (r) => <Badge>{String(r.healthStatus)}</Badge> },
            {
              key: 'healthResults',
              label: 'Recent checks',
              render: (r) => (
                <details>
                  <summary>History</summary>
                  <pre className="code">{JSON.stringify(r.healthResults, null, 2)}</pre>
                </details>
              ),
            },
          ]}
          actions={(r) => (
            <>
              <Button size="sm" variant="outline" onClick={() => check.mutate(r.id)}>
                Check now
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  monitor.mutate({
                    id: r.id,
                    enabled: !(r.healthCheck as { enabled?: boolean } | null)?.enabled,
                  })
                }
              >
                {(r.healthCheck as { enabled?: boolean } | null)?.enabled ? 'Pause' : 'Enable'} monitoring
              </Button>
            </>
          )}
        />
      )}
    </div>
  );
}
export function Approvals() {
  const query = useData<Row[]>('/approvals');
  const [selected, setSelected] = useState<Row>();
  const action = useAction(
    (data: Record<string, unknown>) => api.post(`/approvals/${selected!.id}/decision`, data),
    'Decision recorded',
  );
  return (
    <div className="management-page">
      <PageHeader
        title="Approvals"
        description="Review destinations before they become publicly available."
      />
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorState error={query.error} />
      ) : (
        <Table
          rows={query.data?.data ?? []}
          columns={[
            { key: 'link', label: 'Link' },
            { key: 'status', label: 'Status', render: (r) => <Badge>{String(r.status)}</Badge> },
            { key: 'createdAt', label: 'Submitted' },
            {
              key: 'decisions',
              label: 'History',
              render: (r) => (
                <details>
                  <summary>Decisions</summary>
                  <pre className="code">{JSON.stringify(r.decisions, null, 2)}</pre>
                </details>
              ),
            },
          ]}
          actions={(r) =>
            r.status === 'PENDING' && (
              <Button variant="outline" size="sm" onClick={() => setSelected(r)}>
                Review
              </Button>
            )
          }
        />
      )}
      <Modal
        open={!!selected}
        onOpenChange={(v) => {
          if (!v) setSelected(undefined);
        }}
        title="Review link"
      >
        <pre className="code">{JSON.stringify(selected?.link, null, 2)}</pre>
        <SmartForm
          fields={[
            {
              name: 'decision',
              label: 'Decision',
              type: 'select',
              required: true,
              options: ['APPROVED', 'REJECTED', 'CHANGES_REQUESTED'].map((v) => ({
                value: v,
                label: v.replaceAll('_', ' '),
              })),
            },
            { name: 'comment', label: 'Reason and comments', type: 'textarea', required: true },
          ]}
          pending={action.isPending}
          onSubmit={async (d) => {
            await action.mutateAsync(d);
            setSelected(undefined);
          }}
        />
      </Modal>
    </div>
  );
}
export function ActivityLogs() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const path = `/audit-logs?search=${encodeURIComponent(search)}&page=${page}`;
  const query = useData<Row[]>(path);
  return (
    <div className="management-page">
      <PageHeader
        title="Activity Logs"
        description="Workspace changes, actors, and operation outcomes."
        actions={
          <>
            {['csv', 'json'].map((f) => (
              <Button
                key={f}
                variant="outline"
                onClick={() =>
                  void download(`${path}&format=${f}`, `audit.${f}`).catch((e) => toast.error(e.message))
                }
              >
                Export {f.toUpperCase()}
              </Button>
            ))}
          </>
        }
      />
      <div className="management-toolbar">
        <div className="management-search">
          <Search size={16} aria-hidden="true" />
          <input
            aria-label="Search audit logs"
            placeholder="Search action, actor, or resource ID"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorState error={query.error} />
      ) : (
        <Table
          rows={query.data?.data ?? []}
          columns={[
            { key: 'createdAt', label: 'When' },
            { key: 'actorId', label: 'Actor' },
            { key: 'action', label: 'Action' },
            { key: 'resourceType', label: 'Resource' },
            { key: 'outcome', label: 'Outcome' },
            {
              key: 'after',
              label: 'Changes',
              render: (r) => (
                <details>
                  <summary>Details</summary>
                  <pre className="code">{JSON.stringify({ before: r.before, after: r.after }, null, 2)}</pre>
                </details>
              ),
            },
          ]}
        />
      )}
      <div className="pagination">
        <Button variant="outline" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
          Previous
        </Button>
        <span>Page {page}</span>
        <Button
          variant="outline"
          disabled={page * 25 >= (query.data?.meta?.total ?? 0)}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

function GoalProgress({ id }: { id: string }) {
  const query = useData<Row[]>(`/campaigns/${id}/goal-progress`);
  return (
    <div className="section-gap">
      <h3>Recorded goal progress</h3>
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorState error={query.error} />
      ) : (
        <Table
          rows={query.data?.data ?? []}
          columns={[
            { key: 'name', label: 'Goal' },
            { key: 'target', label: 'Target' },
            { key: 'conversions', label: 'Recorded events' },
          ]}
        />
      )}
    </div>
  );
}
