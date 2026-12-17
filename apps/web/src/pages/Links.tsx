import './core-workspaces.css';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Copy,
  Share2,
  LayoutGrid,
  List,
  Download,
  Upload,
  Search,
  SlidersHorizontal,
  ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { useDebounced } from '../hooks/debounce';
import { usePermission } from '../hooks/permissions';
import { useData, useAction } from '../hooks/data';
import { api, download } from '../services/api';
import { PageHeader, Loading, ErrorState, Empty, Badge, Confirm, SmartForm } from '../components/common';
import { Button } from '../components/ui/button';
import { Modal } from '../components/ui/dialog';
import { LinkForm } from '../features/LinkForm';
import type { LinkRecord, Row } from '../types';
export function Links() {
  const canEdit = usePermission();
  const [params, setParams] = useSearchParams();
  const [create, setCreate] = useState(params.has('create'));
  const [edit, setEdit] = useState<LinkRecord>();
  const [grid, setGrid] = useState(false);
  const [importOpen, setImport] = useState(false);
  const [importResult, setImportResult] = useState<unknown>();
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkOpen, setBulk] = useState(false);
  const client = useQueryClient();
  const debouncedFilters = useDebounced(params.toString());
  const query = useData<LinkRecord[]>(`/links?${debouncedFilters}`);
  const config = useData<{ shortBaseUrl: string }>('/config');
  const folders = useData<Row[]>('/folders');
  const tags = useData<Row[]>('/tags');
  const campaigns = useData<Row[]>('/campaigns');
  const domains = useData<Row[]>('/domains');
  const action = useAction(
    ({ id, changes }: { id: string; changes: unknown }) => api.patch(`/links/${id}`, changes),
    'Link updated',
  );
  const duplicate = useAction((id: string) => api.post(`/links/${id}/duplicate`), 'Draft copy created');
  const batch = useAction(
    (changes: unknown) => api.post('/links/bulk', { ids: selected, changes }),
    'Bulk operation processed',
  );
  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setParams(next);
    setSelected([]);
  };
  const short = (l: LinkRecord) =>
    `${l.domain.platform ? config.data?.data.shortBaseUrl : `https://${l.domain.hostname}`}/${l.code}`;
  const saved = () => {
    setCreate(false);
    setEdit(undefined);
    void client.invalidateQueries();
    toast.success('Link saved');
  };
  const controls = (l: LinkRecord) =>
    !canEdit ? (
      <Button asChild variant="outline" size="sm">
        <Link to={`/app/links/${l.id}`}>View</Link>
      </Button>
    ) : (
      <div className="row-actions">
        <Button
          size="sm"
          variant="ghost"
          title="Copy short URL"
          onClick={() => void navigator.clipboard.writeText(short(l)).then(() => toast.success('Copied'))}
        >
          <Copy size={15} />
          <span className="sr-only">Copy</span>
        </Button>
        <Button
          size="sm"
          variant="ghost"
          title="Share link"
          onClick={() => {
            if (navigator.share) void navigator.share({ title: l.title, url: short(l) }).catch(() => {});
            else void navigator.clipboard.writeText(short(l)).then(() => toast.success('Copied share URL'));
          }}
        >
          <Share2 size={15} />
          <span className="sr-only">Share</span>
        </Button>
        <Button size="sm" variant="outline" onClick={() => setEdit(l)}>
          Edit
        </Button>
        <Button size="sm" variant="ghost" onClick={() => duplicate.mutate(l.id)}>
          Duplicate
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() =>
            action.mutate({ id: l.id, changes: { status: l.status === 'ARCHIVED' ? 'DRAFT' : 'ARCHIVED' } })
          }
        >
          {l.status === 'ARCHIVED' ? 'Restore' : 'Archive'}
        </Button>
        {l.status === 'DELETED' ? (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => action.mutate({ id: l.id, changes: { status: 'DRAFT' } })}
            >
              Restore
            </Button>
            <Confirm
              title="Permanently delete link?"
              description="The link and its analytics will be permanently removed."
              onConfirm={async () => {
                await api.delete(`/links/${l.id}`, { confirmation: 'DELETE' });
                await client.invalidateQueries();
              }}
            >
              Delete forever
            </Confirm>
          </>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => action.mutate({ id: l.id, changes: { status: 'DELETED' } })}
          >
            Trash
          </Button>
        )}
      </div>
    );
  return (
    <div className="links-workspace">
      <PageHeader
        title="Links"
        description="Create, organize, and control every destination."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/app/organization">Folders & tags</Link>
            </Button>
            <Button disabled={!canEdit} variant="outline" onClick={() => setImport(true)}>
              <Upload size={16} />
              Import
            </Button>
            <Button disabled={!canEdit} onClick={() => setCreate(true)}>
              <Plus size={16} />
              Create link
            </Button>
          </>
        }
      />
      <div className="link-browser">
        <div className="link-browser-toolbar">
          <div className="link-browser-search">
            <Search size={17} aria-hidden="true" />
            <input
              aria-label="Search links"
              placeholder="Search title, short code or destination…"
              value={params.get('search') ?? ''}
              onChange={(e) => setFilter('search', e.target.value)}
            />
          </div>
          <Button
            variant="outline"
            aria-pressed={params.has('favorite')}
            onClick={() => setFilter('favorite', params.get('favorite') ? '' : 'true')}
          >
            Favorites
          </Button>
          <Button
            variant="outline"
            onClick={() => setGrid((v) => !v)}
            aria-label="Toggle table or grid"
            aria-pressed={grid}
          >
            {grid ? <List size={18} /> : <LayoutGrid size={18} />}
          </Button>
        </div>
        <details
          className="link-browser-filters"
          open={
            ['status', 'folderId', 'tagId', 'campaignId', 'domainId', 'sort', 'direction'].some((name) =>
              params.has(name),
            ) || undefined
          }
        >
          <summary>
            <SlidersHorizontal size={15} aria-hidden="true" />
            <span>Filters and sorting</span>
            <ChevronRight className="filter-disclosure-icon" size={15} aria-hidden="true" />
          </summary>
          <div className="filters">
            <select
              aria-label="Status"
              value={params.get('status') ?? ''}
              onChange={(e) => setFilter('status', e.target.value)}
            >
              <option value="">All statuses</option>
              {[
                'DRAFT',
                'PENDING',
                'REJECTED',
                'SCHEDULED',
                'ACTIVE',
                'DISABLED',
                'EXPIRED',
                'ARCHIVED',
                'QUARANTINED',
                'DELETED',
              ].map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0) + s.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
            {[
              ['folderId', 'Folder', folders],
              ['tagId', 'Tag', tags],
              ['campaignId', 'Campaign', campaigns],
              ['domainId', 'Domain', domains],
            ].map(([key, label, data]) => (
              <select
                key={String(key)}
                aria-label={String(label)}
                value={params.get(String(key)) ?? ''}
                onChange={(e) => setFilter(String(key), e.target.value)}
              >
                <option value="">All {String(label).toLowerCase()}s</option>
                {(data as typeof folders).data?.data.map((r) => (
                  <option key={r.id} value={r.id}>
                    {String(r.name ?? r.hostname)}
                  </option>
                ))}
              </select>
            ))}
            <select
              aria-label="Sort links"
              value={params.get('sort') ?? 'createdAt'}
              onChange={(e) => setFilter('sort', e.target.value)}
            >
              {[
                ['createdAt', 'Date created'],
                ['updatedAt', 'Last updated'],
                ['title', 'Title'],
                ['clickCount', 'Clicks'],
                ['lastAccessedAt', 'Recently accessed'],
              ].map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <select
              aria-label="Sort direction"
              value={params.get('direction') ?? 'desc'}
              onChange={(e) => setFilter('direction', e.target.value)}
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </div>
        </details>
        <div className="link-browser-export actions">
          <span>Export</span>
          {['csv', 'json'].map((f) => (
            <Button
              key={f}
              size="sm"
              variant="outline"
              onClick={() =>
                void download(`/links/export?format=${f}`, `links.${f}`).catch((e) => toast.error(e.message))
              }
            >
              <Download size={14} />
              {f.toUpperCase()}
            </Button>
          ))}
        </div>
      </div>
      {!!selected.length && (
        <div className="notice actions">
          {selected.length} selected
          <Button size="sm" onClick={() => batch.mutate({ status: 'ARCHIVED' })}>
            Archive
          </Button>
          <Button size="sm" variant="outline" onClick={() => batch.mutate({ status: 'DELETED' })}>
            Move to trash
          </Button>
          <Button size="sm" variant="outline" onClick={() => setBulk(true)}>
            Edit selected
          </Button>
        </div>
      )}
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : !query.data?.data.length ? (
        <Empty title="No links found" description="Create a short link or adjust your filters." />
      ) : grid ? (
        <div className="link-grid">
          {query.data.data.map((l) => (
            <article key={l.id} className="card">
              <Badge>{l.effectiveStatus}</Badge>
              <h2 className="section-gap">
                <Link to={`/app/links/${l.id}`}>{l.title || l.code}</Link>
              </h2>
              <p className="truncate muted">{l.destination}</p>
              <p>{l.clickCount} clicks</p>
              {controls(l)}
            </article>
          ))}
        </div>
      ) : (
        <div className="table-wrap links-table">
          <table role="table" aria-label="Workspace links">
            <thead role="rowgroup">
              <tr role="row">
                <th role="columnheader">
                  <input
                    type="checkbox"
                    aria-label="Select all on this page"
                    checked={selected.length === query.data.data.length}
                    onChange={(e) => setSelected(e.target.checked ? query.data!.data.map((l) => l.id) : [])}
                  />
                  <span className="links-table-mobile">Select all</span>
                </th>
                <th role="columnheader">Link</th>
                <th role="columnheader">Status</th>
                <th role="columnheader">Clicks</th>
                <th role="columnheader">Actions</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {query.data.data.map((l) => (
                <tr key={l.id} role="row">
                  <td role="cell">
                    <input
                      type="checkbox"
                      aria-label={`Select ${l.title || l.code}`}
                      checked={selected.includes(l.id)}
                      onChange={(e) =>
                        setSelected((s) => (e.target.checked ? [...s, l.id] : s.filter((id) => id !== l.id)))
                      }
                    />
                  </td>
                  <td role="cell">
                    <Link className="link-title" to={`/app/links/${l.id}`}>
                      {l.title || `/${l.code}`}
                    </Link>
                    <small className="truncate muted">{l.destination}</small>
                    <small>{short(l)}</small>
                  </td>
                  <td role="cell">
                    <Badge>{l.effectiveStatus}</Badge>
                  </td>
                  <td role="cell">
                    {l.clickCount.toLocaleString()}
                    <span className="links-table-mobile"> clicks</span>
                  </td>
                  <td role="cell">{controls(l)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="pagination">
        <span className="muted">
          {query.data?.meta?.total ?? 0} {query.data?.meta?.total === 1 ? 'link' : 'links'}
        </span>
        <div className="actions">
          <Button
            variant="outline"
            disabled={Number(params.get('page') ?? 1) <= 1}
            onClick={() => setFilter('page', String(Number(params.get('page') ?? 1) - 1))}
          >
            Previous
          </Button>
          <span>Page {params.get('page') ?? 1}</span>
          <Button
            variant="outline"
            disabled={Number(params.get('page') ?? 1) >= (query.data?.meta?.pages ?? 1)}
            onClick={() => setFilter('page', String(Number(params.get('page') ?? 1) + 1))}
          >
            Next
          </Button>
        </div>
      </div>
      <Modal
        open={create || !!edit}
        onOpenChange={(open) => {
          if (!open) {
            setCreate(false);
            setEdit(undefined);
          }
        }}
        title={edit ? 'Edit link' : 'Create a short link'}
      >
        <LinkForm
          key={edit?.id ?? 'new'}
          link={edit}
          prefill={params.get('destination') ?? undefined}
          onSaved={saved}
        />
      </Modal>
      <Modal
        open={importOpen}
        onOpenChange={setImport}
        title="Import CSV"
        description="Columns: destination, code, title, description. Up to 500 rows; imported links start as drafts."
      >
        <input
          type="file"
          accept=".csv,text/csv"
          aria-label="CSV file"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (file) {
              if (file.size > 1000000) {
                toast.error('Maximum file size is 1 MB');
                return;
              }
              try {
                const result = await api.post('/links/import', { csv: await file.text() });
                setImportResult(result.data);
                await client.invalidateQueries();
              } catch (err) {
                toast.error((err as Error).message);
              }
            }
          }}
        />
        {importResult !== undefined && <pre className="code">{JSON.stringify(importResult, null, 2)}</pre>}
      </Modal>
      <Modal open={bulkOpen} onOpenChange={setBulk} title="Bulk edit selected links">
        <SmartForm
          fields={[
            {
              name: 'folderId',
              label: 'Folder',
              type: 'select',
              options: folders.data?.data.map((r) => ({ value: r.id, label: String(r.name) })),
            },
            {
              name: 'tags',
              label: 'Tags',
              type: 'multiselect',
              options: tags.data?.data.map((r) => ({ value: r.id, label: String(r.name) })),
              hint: 'Choose tags to replace the assignment on selected links.',
            },
            { name: 'clearTags', label: 'Clear all tags', type: 'checkbox' },
            { name: 'clearFolder', label: 'Remove folder assignment', type: 'checkbox' },
            {
              name: 'status',
              label: 'Status',
              type: 'select',
              options: ['DRAFT', 'ACTIVE', 'DISABLED', 'ARCHIVED', 'DELETED'].map((s) => ({
                value: s,
                label: s,
              })),
            },
          ]}
          onSubmit={async (d) => {
            const { clearTags, clearFolder, ...values } = d;
            const changes = Object.fromEntries(
              Object.entries(values).filter(([, v]) => v !== '' && (!Array.isArray(v) || v.length > 0)),
            );
            if (clearTags) changes.tags = [];
            if (clearFolder) changes.folderId = null;
            const result = await api.post('/links/bulk', { ids: selected, changes });
            toast.info(JSON.stringify(result.data));
            await client.invalidateQueries();
            setBulk(false);
          }}
        />
      </Modal>
    </div>
  );
}
