import { useEffect, useRef, useState } from 'react';
import QRCodeStyling from 'qr-code-styling';
import { Download, Plus } from 'lucide-react';
import { PageHeader } from '../components/common';
import { LinkPicker } from '../components/LinkPicker';
import { WorkspaceList } from '../components/WorkspaceList';
import { Button } from '../components/ui/button';
import { Modal } from '../components/ui/dialog';
import { usePermission } from '../hooks/permissions';
import { api, saveBlob } from '../services/api';
import { renderQR } from '../lib/qr-export';

type QR = {
  id: string;
  title: string;
  archived: boolean;
  payload: string;
  configuration: {
    foreground: string;
    background: string;
    style: 'square' | 'rounded' | 'dots';
    size: number;
    errorCorrection: 'L' | 'M' | 'Q' | 'H';
    logo?: string | null;
    frame: boolean;
    cta: string;
  };
};

function QRCode({ code }: { code: QR }) {
  const preview = useRef<HTMLDivElement>(null);
  const instance = useRef<QRCodeStyling>(undefined);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  useEffect(() => {
    const config = code.configuration;
    const qr = new QRCodeStyling({
      width: config.size,
      height: config.size,
      type: 'svg',
      data: code.payload,
      margin: 24,
      dotsOptions: { color: config.foreground, type: config.style },
      backgroundOptions: { color: config.background },
      qrOptions: { errorCorrectionLevel: config.errorCorrection },
      image: config.logo ?? undefined,
      imageOptions: { crossOrigin: 'anonymous', margin: 6, imageSize: 0.22 },
    });
    preview.current?.replaceChildren();
    qr.append(preview.current ?? undefined);
    instance.current = qr;
  }, [code]);
  const download = async () => {
    if (!instance.current || downloading) return;
    setDownloading(true);
    setDownloadError('');
    try {
      saveBlob(await renderQR(instance.current, code.configuration, 'png'), `qr-${code.id}.png`);
    } catch {
      setDownloadError('Could not prepare the PNG. Try downloading again.');
    } finally {
      setDownloading(false);
    }
  };
  return (
    <li className="group flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4 transition-colors hover:bg-slate-50/80">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <div className="grid h-[76px] w-[76px] shrink-0 place-items-center bg-white p-1 ring-1 ring-slate-200">
          <div className="qr-preview w-full" ref={preview} role="img" aria-label={`QR code for ${code.title}`} />
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <strong className="break-words text-sm font-semibold text-slate-950">{code.title}</strong>
            {code.archived && <span className="text-xs font-medium text-slate-600">Archived</span>}
          </div>
          <a
            className="block max-w-3xl break-all text-sm text-blue-800 underline decoration-transparent underline-offset-4 transition-colors hover:text-blue-950 hover:decoration-current focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
            href={code.payload}
            target="_blank"
            rel="noreferrer"
          >
            {code.payload}
          </a>
        </div>
      </div>
      <Button
        className="shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
        variant="outline"
        disabled={downloading}
        aria-busy={downloading}
        onClick={() => void download()}
      >
        <Download size={16} aria-hidden="true" /> {downloading ? 'Preparing…' : 'Download PNG'}
      </Button>
      {downloadError && <p className="basis-full text-sm font-medium text-red-800" role="alert">{downloadError}</p>}
    </li>
  );
}

export function QRCodes() {
  const canEdit = usePermission();
  const [open, setOpen] = useState(false);
  return (
    <>
      <PageHeader
        title="QR Codes"
        description="Generate and download scannable codes for your short links."
        actions={
          canEdit && (
            <Button onClick={() => setOpen(true)}>
              <Plus size={16} /> Create QR code
            </Button>
          )
        }
      />
      <WorkspaceList<QR> path="/qr-codes" empty="No QR codes yet">
        {(items) => (
          <ul className="divide-y divide-slate-200/90" aria-label="QR codes">
            {items.map((item) => (
              <QRCode key={item.id} code={item} />
            ))}
          </ul>
        )}
      </WorkspaceList>
      <Modal title="Create QR code" open={open} onOpenChange={setOpen}>
        <LinkPicker
          label="Generate QR code"
          onPick={async (link) => {
            await api.post('/qr-codes', {
              linkId: link.id,
              title: link.title || link.code,
              configuration: {},
            });
            setOpen(false);
          }}
        />
      </Modal>
    </>
  );
}
