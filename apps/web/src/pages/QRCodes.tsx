import './core-workspaces.css';
import { useEffect, useRef, useState } from 'react';
import QRCodeStyling from 'qr-code-styling';
import { Link, useSearchParams } from 'react-router-dom';
import { usePermission } from '../hooks/permissions';
import { useData, useAction } from '../hooks/data';
import { api, saveBlob } from '../services/api';
import { renderQR } from '../lib/qr-export';
import { PageHeader, Loading, ErrorState, Empty, Badge, Confirm } from '../components/common';
import { Button } from '../components/ui/button';
import { Modal } from '../components/ui/dialog';
import type { LinkRecord } from '../types';
import { toast } from 'sonner';
import { useApp } from '../stores/app';
type Config = {
  foreground: string;
  background: string;
  style: 'square' | 'rounded' | 'dots';
  size: number;
  errorCorrection: 'L' | 'M' | 'Q' | 'H';
  logo?: string | null;
  frame: boolean;
  cta: string;
};
type QR = {
  id: string;
  linkId: string;
  title: string;
  description: string;
  configuration: Config;
  archived: boolean;
  payload: string;
};
const defaults: Config = {
  foreground: '#111827',
  background: '#ffffff',
  style: 'square',
  size: 512,
  errorCorrection: 'H',
  logo: null,
  frame: false,
  cta: 'Scan to visit',
};
function contrast(a: string, b: string) {
  const luminance = (v: string) => {
    const rgb = [1, 3, 5]
      .map((i) => parseInt(v.slice(i, i + 2), 16) / 255)
      .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  };
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function Preview({
  payload,
  config,
  instance,
}: {
  payload: string;
  config: Config;
  instance?: (qr: QRCodeStyling) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const qr = new QRCodeStyling({
      width: config.size,
      height: config.size,
      type: 'svg',
      data: payload,
      dotsOptions: { color: config.foreground, type: config.style },
      backgroundOptions: { color: config.background },
      image: config.logo ?? undefined,
      imageOptions: { crossOrigin: 'anonymous', margin: 6, imageSize: 0.22 },
      qrOptions: { errorCorrectionLevel: config.errorCorrection },
      margin: 24,
    });
    if (ref.current) {
      ref.current.replaceChildren();
      qr.append(ref.current);
    }
    instance?.(qr);
  }, [payload, config, instance]);
  return (
    <figure
      style={{
        border: config.frame ? `8px solid ${config.foreground}` : undefined,
        borderRadius: config.frame ? 12 : 0,
        padding: config.frame ? 12 : 0,
        background: config.background,
      }}
    >
      <div className="qr-preview" ref={ref} />
      {config.frame && (
        <figcaption style={{ textAlign: 'center', color: config.foreground, fontWeight: 600 }}>
          {config.cta}
        </figcaption>
      )}
    </figure>
  );
}
export function QRCodes() {
  const canEdit = usePermission();
  const [linkSearch, setLinkSearch] = useState('');
  const [params] = useSearchParams();
  const query = useData<QR[]>(
    `/qr-codes${params.get('campaignId') ? `?campaignId=${encodeURIComponent(params.get('campaignId')!)}` : ''}`,
  );
  const links = useData<LinkRecord[]>(`/links?limit=100&search=${encodeURIComponent(linkSearch)}`);
  const platform = useData<{ shortBaseUrl: string }>('/config');
  const [open, setOpen] = useState(false);
  const [bulk, setBulk] = useState(false);
  const [bulkIds, setBulkIds] = useState<string[]>([]);
  const [editing, setEditing] = useState<QR>();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [linkId, setLink] = useState('');
  const [config, setConfig] = useState<Config>(defaults);
  const [exporting, setExporting] = useState<QR>();
  const qrRef = useRef<QRCodeStyling | undefined>(undefined);
  const action = useAction(({ id, body }: { id: string; body: unknown }) =>
    api.patch(`/qr-codes/${id}`, body),
  );
  const duplicate = useAction((id: string) => api.post(`/qr-codes/${id}/duplicate`), 'QR code duplicated');
  const save = useAction(
    () =>
      editing
        ? api.patch(`/qr-codes/${editing.id}`, { title, description, configuration: config })
        : api.post('/qr-codes', { linkId, title, description, configuration: config }),
    'QR code saved',
  );
  const selected = links.data?.data.find((l) => l.id === linkId);
  const payload =
    editing?.payload ??
    (selected
      ? `${selected.domain.platform ? platform.data?.data.shortBaseUrl : `https://${selected.domain.hostname}`}/${selected.code}`
      : 'https://example.org');
  const edit = (q?: QR) => {
    setEditing(q);
    setTitle(q?.title ?? '');
    setDescription(q?.description ?? '');
    setLink(q?.linkId ?? '');
    setConfig(q?.configuration ?? defaults);
    setOpen(true);
  };
  // Opening /app/qr-codes?linkId=... (from a link's detail page) starts a QR code for that link.
  const requestedLink = params.get('linkId');
  useEffect(() => {
    if (!requestedLink) return;
    edit();
    setLink(requestedLink);
  }, [requestedLink]);
  const pdf = async () => {
    if (!exporting || !qrRef.current) return;
    const blob = await renderQR(qrRef.current, exporting.configuration, 'png');
    if (!(blob instanceof Blob)) throw new Error('Unable to render QR');
    const reader = new FileReader();
    reader.onload = async () => {
      const csrf =
        document.cookie
          .split('; ')
          .find((c) => c.startsWith('sl_csrf='))
          ?.slice(8) ?? '';
      const response = await fetch(`/api/v1/qr-codes/${exporting.id}/pdf`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Workspace-Id': useApp.getState().workspaceId,
          'X-CSRF-Token': decodeURIComponent(csrf),
        },
        body: JSON.stringify({ image: reader.result }),
      });
      if (!response.ok) {
        toast.error('PDF generation failed');
        return;
      }
      const { saveBlob } = await import('../services/api');
      saveBlob(await response.blob(), `${exporting.title}.pdf`);
    };
    reader.readAsDataURL(blob);
  };
  return (
    <div className="qr-workspace">
      <PageHeader
        title="QR Codes"
        description="Create QR codes and track scans by code."
        actions={
          <>
            <Button disabled={!canEdit} variant="outline" onClick={() => setBulk(true)}>
              Bulk generate
            </Button>
            <Button disabled={!canEdit} onClick={() => edit()}>
              Create QR code
            </Button>
          </>
        }
      />
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorState error={query.error} />
      ) : !query.data?.data.length ? (
        <Empty title="No QR codes yet" description="Create a QR code from a managed short link." />
      ) : (
        <div className="qr-library">
          {query.data.data.map((q) => (
            <article className="qr-record" key={q.id}>
              <Preview payload={q.payload} config={{ ...q.configuration, size: 200 }} />
              <div className="qr-record-body">
                <h2>{q.title}</h2>
                <p className="muted">{q.description}</p>
                {q.archived && <Badge>ARCHIVED</Badge>}
                <div className="actions">
                  <Button size="sm" variant="outline" disabled={!canEdit} onClick={() => edit(q)}>
                    Edit
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setExporting(q)}>
                    Export
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={!canEdit}
                    onClick={() => duplicate.mutate(q.id)}
                  >
                    Duplicate
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={!canEdit}
                    onClick={() => action.mutate({ id: q.id, body: { archived: !q.archived } })}
                  >
                    {q.archived ? 'Restore' : 'Archive'}
                  </Button>
                  <Button asChild size="sm" variant="ghost">
                    <Link to={`/app/analytics?qrCodeId=${q.id}`}>Analytics</Link>
                  </Button>
                  {canEdit && (
                    <Confirm
                      title="Delete QR code?"
                      description="Downloaded QR images still point to the underlying short link; attribution will stop for this identifier."
                      onConfirm={async () => {
                        await api.delete(`/qr-codes/${q.id}`);
                        await query.refetch();
                      }}
                    >
                      Delete
                    </Confirm>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      <Modal
        open={bulk}
        onOpenChange={setBulk}
        title="Bulk QR generation"
        description="Select managed short links to create separately attributed QR codes."
      >
        <input
          aria-label="Search links for QR generation"
          placeholder="Search links"
          value={linkSearch}
          onChange={(e) => setLinkSearch(e.target.value)}
        />
        <select
          multiple
          aria-label="Links for bulk QR generation"
          value={bulkIds}
          onChange={(e) => setBulkIds(Array.from(e.target.selectedOptions, (o) => o.value))}
        >
          {links.data?.data.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title || l.code}
            </option>
          ))}
        </select>
        <Button
          className="section-gap"
          disabled={!bulkIds.length}
          onClick={async () => {
            try {
              await api.post('/qr-codes/bulk', { linkIds: bulkIds, configuration: defaults });
              await query.refetch();
              setBulk(false);
              toast.success('QR codes created');
            } catch (e) {
              toast.error((e as Error).message);
            }
          }}
        >
          Generate {bulkIds.length} QR codes
        </Button>
      </Modal>
      <Modal open={open} onOpenChange={setOpen} title={editing ? 'Edit QR code' : 'Create QR code'}>
        <form
          className="form"
          onSubmit={async (e) => {
            e.preventDefault();
            await save.mutateAsync();
            setOpen(false);
          }}
        >
          <label>
            Title
            <input required value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label>
            Description
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          {!editing && (
            <label>
              Search links
              <input value={linkSearch} onChange={(e) => setLinkSearch(e.target.value)} />
            </label>
          )}
          {!editing && (
            <label>
              Managed short link
              <select required value={linkId} onChange={(e) => setLink(e.target.value)}>
                <option value="">Select link</option>
                {links.data?.data.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title || l.code}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="equal-columns">
            <label>
              Foreground
              <input
                type="color"
                value={config.foreground}
                onChange={(e) => setConfig((c) => ({ ...c, foreground: e.target.value }))}
              />
            </label>
            <label>
              Background
              <input
                type="color"
                value={config.background}
                onChange={(e) => setConfig((c) => ({ ...c, background: e.target.value }))}
              />
            </label>
          </div>
          <label>
            Dot style
            <select
              value={config.style}
              onChange={(e) => setConfig((c) => ({ ...c, style: e.target.value as Config['style'] }))}
            >
              {['square', 'rounded', 'dots'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Dimensions
            <input
              type="number"
              min="128"
              max="2048"
              value={config.size}
              onChange={(e) => setConfig((c) => ({ ...c, size: Number(e.target.value) || 128 }))}
            />
          </label>
          <label>
            Error correction
            <select
              value={config.errorCorrection}
              onChange={(e) =>
                setConfig((c) => ({ ...c, errorCorrection: e.target.value as Config['errorCorrection'] }))
              }
            >
              {['L', 'M', 'Q', 'H'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Center logo (PNG, JPEG, WebP; 100 KB maximum)
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.size > 100000 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
                  toast.error('Use a PNG, JPEG or WebP under 100 KB');
                  return;
                }
                const reader = new FileReader();
                reader.onload = () => setConfig((c) => ({ ...c, logo: String(reader.result) }));
                reader.readAsDataURL(file);
              }}
            />
          </label>
          {config.logo && (
            <Button type="button" variant="ghost" onClick={() => setConfig((c) => ({ ...c, logo: null }))}>
              Remove logo
            </Button>
          )}
          <label className="actions">
            <input
              type="checkbox"
              checked={config.frame}
              onChange={(e) => setConfig((c) => ({ ...c, frame: e.target.checked }))}
            />
            Add frame
          </label>
          <label>
            Call to action
            <input
              maxLength={80}
              value={config.cta}
              onChange={(e) => setConfig((c) => ({ ...c, cta: e.target.value }))}
            />
          </label>
          {(selected || editing) && <Preview payload={payload} config={config} />}
          <p className={contrast(config.foreground, config.background) < 4.5 ? 'error' : 'muted'}>
            Contrast ratio: {contrast(config.foreground, config.background).toFixed(1)}:1. Test the downloaded
            code on physical devices before printing. Logos and styling may reduce scan reliability.
          </p>
          {save.error && <p className="error">{save.error.message}</p>}
          <Button disabled={save.isPending || contrast(config.foreground, config.background) < 3}>
            Save QR code
          </Button>
        </form>
      </Modal>
      <Modal
        open={!!exporting}
        onOpenChange={(v) => {
          if (!v) setExporting(undefined);
        }}
        title="Export QR code"
      >
        {exporting && (
          <Preview
            payload={exporting.payload}
            config={exporting.configuration}
            instance={(qr) => {
              qrRef.current = qr;
            }}
          />
        )}
        <div className="actions">
          <Button
            onClick={() => {
              if (qrRef.current && exporting)
                void renderQR(qrRef.current, exporting.configuration, 'png')
                  .then((b) => saveBlob(b, `${exporting.title}.png`))
                  .catch((e) => toast.error(e.message));
            }}
          >
            PNG
          </Button>
          <Button
            onClick={() => {
              if (qrRef.current && exporting)
                void renderQR(qrRef.current, exporting.configuration, 'svg')
                  .then((b) => saveBlob(b, `${exporting.title}.svg`))
                  .catch((e) => toast.error(e.message));
            }}
          >
            SVG
          </Button>
          <Button onClick={() => void pdf().catch((e) => toast.error(e.message))}>PDF</Button>
        </div>
      </Modal>
    </div>
  );
}
