import { ManagementNavigation } from './ManagementNavigation';
import { useState } from 'react';
import { webhookEvents } from '@scalelink/shared';
import { toast } from 'sonner';
import { ResourceManager } from '../components/ResourceManager';
import { PageHeader, SmartForm, Table } from '../components/common';
import { Button } from '../components/ui/button';
import { Modal } from '../components/ui/dialog';
import { api } from '../services/api';
import { useAction } from '../hooks/data';
import type { Row } from '../types';
export function Developers() {
  const [tab, setTab] = useState('keys');
  const [secret, setSecret] = useState('');
  const [deliveries, setDeliveries] = useState<Row[]>();
  const [response, setResponse] = useState<unknown>();
  const rotate = useAction(async ({ kind, id }: { kind: string; id: string }) => {
    const result = await api.post<{ secret: string }>(`/${kind}/${id}/rotate`);
    setSecret(result.data.secret);
  }, 'Secret rotated');
  const test = useAction((id: string) => api.post(`/webhooks/${id}/test`), 'Test delivery queued');
  const retry = useAction((id: string) => api.post(`/webhook-deliveries/${id}/retry`), 'Retry queued');
  const reveal = (result: unknown) => {
    const value = (result as { data: { secret?: string } }).data.secret;
    if (value) setSecret(value);
  };
  return (
    <div className="management-page">
      <PageHeader title="Developers" description="Integrate with the workspace management API." />
      <div className="management-layout">
        <ManagementNavigation
          label="Developer tools"
          sections={['keys', 'webhooks', 'documentation', 'playground']}
          current={tab}
          onChange={setTab}
        />
        <div className="management-content">
          {tab === 'keys' && (
            <ResourceManager
              title="API keys"
              nested
              description="Secrets are shown once and stored as hashes. Keys are scoped to this workspace."
              path="/api-keys"
              createDefaults={{ scopes: ['read'], dailyQuota: 10000, rateLimit: 120 }}
              fields={[
                { name: 'name', label: 'Name', required: true },
                { name: 'description', label: 'Description', type: 'textarea' },
                {
                  name: 'scopes',
                  label: 'Scopes',
                  type: 'multiselect',
                  required: true,
                  options: [
                    { value: 'read', label: 'Read' },
                    { value: 'write', label: 'Write' },
                    { value: 'conversions', label: 'Conversions' },
                  ],
                  hint: 'Hold Ctrl/Cmd to select several. Admin and account operations require a browser session.',
                },
                { name: 'expiresAt', label: 'Expires', type: 'datetime-local' },
                { name: 'dailyQuota', label: 'Daily quota', type: 'number', min: 1 },
                { name: 'rateLimit', label: 'Requests per minute', type: 'number', min: 1 },
              ]}
              columns={[
                { key: 'name', label: 'Name' },
                { key: 'prefix', label: 'Prefix' },
                { key: 'scopes', label: 'Scopes' },
                { key: 'lastUsedAt', label: 'Last used' },
                { key: 'expiresAt', label: 'Expires' },
                { key: 'revokedAt', label: 'Revoked' },
                {
                  key: 'usage',
                  label: 'Usage',
                  render: (r) => (
                    <details>
                      <summary>Daily requests</summary>
                      <pre className="code">{JSON.stringify(r.usage, null, 2)}</pre>
                    </details>
                  ),
                },
              ]}
              allowEdit
              onSecret={reveal}
              actions={(r) =>
                !r.revokedAt && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => rotate.mutate({ kind: 'api-keys', id: r.id })}
                  >
                    Rotate
                  </Button>
                )
              }
            />
          )}{' '}
          {tab === 'webhooks' && (
            <ResourceManager
              title="Webhooks"
              nested
              description="HMAC-signed events with bounded retries and public-network-only delivery."
              path="/webhooks"
              fields={[
                { name: 'name', label: 'Name', required: true },
                { name: 'url', label: 'Public endpoint URL', type: 'url', required: true },
                {
                  name: 'events',
                  label: 'Subscribed events',
                  type: 'list',
                  required: true,
                  hint: webhookEvents.join(', '),
                },
                { name: 'enabled', label: 'Enabled', type: 'checkbox' },
              ]}
              columns={[
                { key: 'name', label: 'Name' },
                { key: 'url', label: 'Endpoint' },
                { key: 'events', label: 'Events' },
                { key: 'enabled', label: 'Enabled' },
              ]}
              onSecret={reveal}
              actions={(r) => (
                <>
                  <Button variant="outline" size="sm" onClick={() => test.mutate(r.id)}>
                    Test
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => rotate.mutate({ kind: 'webhooks', id: r.id })}
                  >
                    Rotate secret
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setDeliveries(r.deliveries as Row[])}>
                    Deliveries
                  </Button>
                </>
              )}
            />
          )}{' '}
          {tab === 'documentation' && (
            <div className="card">
              <h2>Management API</h2>
              <p>
                Base path: <code>/api/v1</code>. Send <code>Authorization: Bearer sl_…</code> and{' '}
                <code>X-Workspace-Id</code> for key-authenticated requests.
              </p>
              <p>
                Cookie-authenticated mutations require <code>X-CSRF-Token</code> and the configured
                application Origin. Workspace roles are enforced server-side.
              </p>
              <p>
                HTTP errors use <code>{'{ error: { code, message, issues? } }'}</code>. Lists return{' '}
                <code>{'{ data, meta: { page, limit, total } }'}</code> where paginated.
              </p>
              <p>
                Webhook signatures: HMAC-SHA256 over <code>timestamp + "." + rawBody</code>. Read{' '}
                <code>X-ScaleLink-Timestamp</code> and <code>X-ScaleLink-Signature</code>; verify timestamps
                within five minutes and deduplicate <code>X-ScaleLink-Id</code>.
              </p>
              <p>
                Conversion ingestion: POST <code>/conversions</code> with a workspace key scoped to{' '}
                <code>conversions</code>, a linkId, unique eventKey, goal, optional value, and optional
                clickEventId.
              </p>
              <Button asChild>
                <a href="/docs" target="_blank" rel="noreferrer">
                  Open interactive Swagger documentation
                </a>
              </Button>
            </div>
          )}
          {tab === 'playground' && (
            <div className="card">
              <h2>API playground</h2>
              <p className="muted">
                Requests use your current session and workspace permissions. Only local management API paths
                are accepted.
              </p>
              <SmartForm
                fields={[
                  {
                    name: 'method',
                    label: 'Method',
                    type: 'select',
                    required: true,
                    options: ['GET', 'POST', 'PATCH', 'DELETE'].map((v) => ({ value: v, label: v })),
                  },
                  { name: 'path', label: 'Path', required: true, hint: 'For example /links?limit=5' },
                  { name: 'body', label: 'JSON body', type: 'json' },
                ]}
                initial={{ method: 'GET', path: '/links?limit=5', body: {} }}
                label="Send request"
                onSubmit={async (d) => {
                  const path = String(d.path);
                  if (!/^\/[a-z0-9/?=&_%.-]+$/i.test(path) || path.startsWith('//') || path.includes('..'))
                    throw new Error('Use a local /api/v1 resource path');
                  const method = String(d.method).toLowerCase() as 'get' | 'post' | 'patch' | 'delete';
                  setResponse(method === 'get' ? await api.get(path) : await api[method](path, d.body));
                }}
              />
              {response !== undefined && <pre className="code">{JSON.stringify(response, null, 2)}</pre>}
            </div>
          )}
          <Modal
            open={!!secret}
            onOpenChange={(v) => {
              if (!v) setSecret('');
            }}
            title="Save your secret"
            description="This value will not be displayed again. Store it securely."
          >
            <pre className="code">{secret}</pre>
            <Button
              onClick={() => void navigator.clipboard.writeText(secret).then(() => toast.success('Copied'))}
            >
              Copy secret
            </Button>
          </Modal>
          <Modal
            open={!!deliveries}
            onOpenChange={(v) => {
              if (!v) setDeliveries(undefined);
            }}
            title="Webhook delivery history"
          >
            <Table
              rows={deliveries ?? []}
              columns={[
                { key: 'event', label: 'Event' },
                { key: 'status', label: 'Status' },
                { key: 'httpStatus', label: 'HTTP' },
                { key: 'attempts', label: 'Attempts' },
                { key: 'error', label: 'Failure' },
              ]}
              actions={(r) =>
                r.status !== 'DELIVERED' && (
                  <Button variant="outline" size="sm" onClick={() => retry.mutate(r.id)}>
                    Retry
                  </Button>
                )
              }
            />
          </Modal>
        </div>
      </div>
    </div>
  );
}
