import './management.css';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { usePermission } from '../hooks/permissions';
import { useData, useAction } from '../hooks/data';
import { api, saveBlob } from '../services/api';
import { csv } from '@scalelink/shared';
import { PageHeader, Loading, ErrorState, Badge, Empty, Table } from '../components/common';
import { Button } from '../components/ui/button';
import { Modal } from '../components/ui/dialog';
import type { LinkRecord, Row } from '../types';
type Experiment = {
  id: string;
  name: string;
  status: string;
  startsAt: string | null;
  endsAt: string | null;
  link: { id: string; title: string; code: string };
  variants: { id: string; name: string; destination: string; weight: number }[];
  history: unknown[];
};
export function Experiments() {
  const canEdit = usePermission();
  const [linkSearch, setLinkSearch] = useState('');
  const query = useData<Experiment[]>('/experiments');
  const links = useData<LinkRecord[]>(`/links?limit=100&search=${encodeURIComponent(linkSearch)}`);
  const [params] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string>();
  const [linkId, setLink] = useState(params.get('linkId') ?? '');
  const [name, setName] = useState('');
  const [startsAt, setStart] = useState('');
  const [endsAt, setEnd] = useState('');
  const [variants, setVariants] = useState<
    { id?: string; name: string; destination: string; weight: number }[]
  >([
    { name: 'A', destination: '', weight: 50 },
    { name: 'B', destination: '', weight: 50 },
  ]);
  const action = useAction(
    ({ id, data }: { id: string; data: unknown }) => api.patch(`/experiments/${id}`, data),
    'Experiment updated',
  );
  const create = useAction(() => {
    const data = {
      name,
      variants,
      startsAt: startsAt ? new Date(startsAt).toISOString() : null,
      endsAt: endsAt ? new Date(endsAt).toISOString() : null,
    };
    return editingId
      ? api.put(`/experiments/${editingId}/configuration`, data)
      : api.post(`/links/${linkId}/experiments`, data);
  }, 'Experiment saved');
  return (
    <div className="management-page">
      <PageHeader
        title="A/B Experiments"
        description="Distribute traffic and compare real outcomes. Conversions require recorded conversion events."
        actions={
          <Button
            disabled={!canEdit}
            onClick={() => {
              setEditingId(undefined);
              setName('');
              setStart('');
              setEnd('');
              setVariants([
                { name: 'A', destination: '', weight: 50 },
                { name: 'B', destination: '', weight: 50 },
              ]);
              setOpen(true);
            }}
          >
            Create experiment
          </Button>
        }
      />
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorState error={query.error} />
      ) : !query.data?.data.length ? (
        <Empty
          title="Start with a question"
          description="Create two destination variants to compare their traffic."
        />
      ) : (
        <div className="experiment-list">
          {query.data.data.map((e) => (
            <article className="experiment-article" key={e.id}>
              <header className="experiment-intro">
                <div>
                  <h2>{e.name}</h2>
                  <p className="muted">{e.link.title || e.link.code}</p>
                </div>
                <Badge>{e.status}</Badge>
              </header>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Variant</th>
                      <th>Destination</th>
                      <th>Weight</th>
                      <th>Winner</th>
                    </tr>
                  </thead>
                  <tbody>
                    {e.variants.map((v) => (
                      <tr key={v.id}>
                        <td>{v.name}</td>
                        <td className="truncate">{v.destination}</td>
                        <td>{v.weight}%</td>
                        <td>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!canEdit}
                            onClick={() =>
                              action.mutate({ id: e.id, data: { status: 'STOPPED', winnerId: v.id } })
                            }
                          >
                            Select winner
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="actions section-gap">
                {canEdit && ['DRAFT', 'PAUSED'].includes(e.status) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingId(e.id);
                      setName(e.name);
                      setLink(e.link.id);
                      setStart(e.startsAt?.slice(0, 16) ?? '');
                      setEnd(e.endsAt?.slice(0, 16) ?? '');
                      setVariants(e.variants.map((v) => ({ ...v })));
                      setOpen(true);
                    }}
                  >
                    Edit configuration
                  </Button>
                )}
                {['RUNNING', 'PAUSED', 'STOPPED', 'SCHEDULED'].map((status) => (
                  <Button
                    key={status}
                    size="sm"
                    variant="outline"
                    disabled={!canEdit}
                    onClick={() => action.mutate({ id: e.id, data: { status } })}
                  >
                    {{ RUNNING: 'Start', PAUSED: 'Pause', STOPPED: 'Stop', SCHEDULED: 'Schedule' }[status]}
                  </Button>
                ))}
                <Button asChild size="sm" variant="outline">
                  <Link to={`/app/analytics?experimentId=${e.id}`}>Compare results</Link>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    saveBlob(new Blob([csv(e.variants)], { type: 'text/csv' }), `${e.name}-variants.csv`)
                  }
                >
                  Export variants
                </Button>
              </div>
              <ExperimentResults id={e.id} />
              <details className="section-gap">
                <summary>Experiment history</summary>
                <pre className="code">{JSON.stringify(e.history, null, 2)}</pre>
              </details>
            </article>
          ))}
        </div>
      )}
      <Modal open={open} onOpenChange={setOpen} title={editingId ? 'Edit experiment' : 'Create experiment'}>
        <form
          className="form"
          onSubmit={async (e) => {
            e.preventDefault();
            await create.mutateAsync();
            setOpen(false);
          }}
        >
          <label>
            Name
            <input required value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            Search links
            <input value={linkSearch} onChange={(e) => setLinkSearch(e.target.value)} />
          </label>
          <label>
            Link
            <select disabled={!!editingId} required value={linkId} onChange={(e) => setLink(e.target.value)}>
              <option value="">Choose a link</option>
              {linkId && !links.data?.data.some((l) => l.id === linkId) && (
                <option value={linkId}>Selected link</option>
              )}
              {links.data?.data.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title || l.code}
                </option>
              ))}
            </select>
          </label>
          {variants.map((v, i) => (
            <fieldset key={i} className="rule-card">
              <legend>Variant {i + 1}</legend>
              <label>
                Name
                <input
                  value={v.name}
                  required
                  onChange={(e) =>
                    setVariants((s) => s.map((r, j) => (j === i ? { ...r, name: e.target.value } : r)))
                  }
                />
              </label>
              <label>
                Destination
                <input
                  type="url"
                  required
                  value={v.destination}
                  onChange={(e) =>
                    setVariants((s) => s.map((r, j) => (j === i ? { ...r, destination: e.target.value } : r)))
                  }
                />
              </label>
              <label>
                Weight (%)
                <input
                  type="number"
                  min="0"
                  max="100"
                  required
                  value={v.weight}
                  onChange={(e) =>
                    setVariants((s) =>
                      s.map((r, j) => (j === i ? { ...r, weight: Number(e.target.value) } : r)),
                    )
                  }
                />
              </label>
              {variants.length > 2 && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setVariants((s) => s.filter((_, j) => i !== j))}
                >
                  Remove variant
                </Button>
              )}
            </fieldset>
          ))}
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              setVariants((s) => [...s, { name: `Variant ${s.length + 1}`, destination: '', weight: 0 }])
            }
          >
            Add variant
          </Button>
          <p className={variants.reduce((s, v) => s + v.weight, 0) === 100 ? 'muted' : 'error'}>
            Total weight: {variants.reduce((s, v) => s + v.weight, 0)}% (must be 100%)
          </p>
          <label>
            Start
            <input type="datetime-local" value={startsAt} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label>
            End
            <input type="datetime-local" value={endsAt} onChange={(e) => setEnd(e.target.value)} />
          </label>
          {create.error && <p className="error">{create.error.message}</p>}
          <Button disabled={create.isPending || variants.reduce((s, v) => s + v.weight, 0) !== 100}>
            {editingId ? 'Save configuration' : 'Create experiment'}
          </Button>
        </form>
      </Modal>
    </div>
  );
}

function ExperimentResults({ id }: { id: string }) {
  const results = useData<Row[]>(`/experiments/${id}/results`);
  return (
    <details className="section-gap">
      <summary>Variant performance and export</summary>
      {results.isPending ? (
        <Loading />
      ) : results.isError ? (
        <ErrorState error={results.error} />
      ) : (
        <>
          <Table
            rows={results.data?.data ?? []}
            columns={[
              { key: 'name', label: 'Variant' },
              { key: 'clicks', label: 'Clicks' },
              { key: 'estimatedVisitors', label: 'Estimated visitors' },
              { key: 'conversions', label: 'Recorded conversions' },
              { key: 'conversionRate', label: 'Events per 100 clicks' },
            ]}
          />
          <p className="muted">Conversion rates remain unavailable until actual attributed events arrive.</p>
          <Button
            variant="outline"
            onClick={() =>
              saveBlob(
                new Blob([csv(results.data?.data ?? [])], { type: 'text/csv' }),
                'experiment-results.csv',
              )
            }
          >
            Export results CSV
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              saveBlob(
                new Blob([JSON.stringify(results.data?.data, null, 2)], { type: 'application/json' }),
                'experiment-results.json',
              )
            }
          >
            Export results JSON
          </Button>
        </>
      )}
    </details>
  );
}
