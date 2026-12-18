import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Copy, Link2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, PageHeader, SmartForm } from '../components/common';
import { WorkspaceList } from '../components/WorkspaceList';
import { Button } from '../components/ui/button';
import { Modal } from '../components/ui/dialog';
import { useData } from '../hooks/data';
import { usePermission } from '../hooks/permissions';
import { api } from '../services/api';
import type { LinkRecord } from '../types';

export function Links() {
  const canEdit = usePermission();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState<LinkRecord>();
  const config = useData<{ shortBaseUrl: string }>('/config');
  const base = config.data?.data.shortBaseUrl;
  const short = (link: LinkRecord) => {
    const host = link.domain.platform ? base : `https://${link.domain.hostname}`;
    return host ? `${host}/${link.code}` : undefined;
  };
  const createdUrl = created && short(created);
  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Short link copied');
    } catch {
      toast.error('Could not copy the link. Select and copy the URL instead.');
    }
  };
  const close = () => {
    setOpen(false);
    setCreated(undefined);
    if (params.has('create')) setParams({}, { replace: true });
  };
  return (
    <>
      <PageHeader
        title="Links"
        description="Create short URLs, then copy or share them wherever you need."
        actions={
          canEdit && (
            <Button onClick={() => setOpen(true)}>
              <Plus size={16} aria-hidden="true" /> Create link
            </Button>
          )
        }
      />
      <WorkspaceList<LinkRecord> path="/links" empty="No links yet" paginated>
        {(links) => (
          <section aria-label="Your short links" className="min-w-0">
            <div className="mb-1 grid grid-cols-[minmax(0,1fr)_auto] gap-4 border-b border-border px-0 pb-2 text-xs font-semibold uppercase tracking-wide text-muted">
              <span>Link</span>
              <span className="pr-2 muted">Actions</span>
            </div>
            <ul className="m-0 list-none divide-y divide-border p-0" aria-label="Short links">
              {links.map((link) => {
                const url = short(link);
                const title = link.title || link.code;
                const active = link.effectiveStatus === 'ACTIVE';
                return (
                  <li
                    key={link.id}
                    className="group grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-3 py-4 transition-colors hover:bg-primary/[0.035] focus-within:bg-primary/[0.035] max-sm:grid-cols-1"
                  >
                    <div className="grid min-w-0 gap-1.5">
                      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                        <Link2 size={15} className="shrink-0 muted" aria-hidden="true" />
                        <strong className="min-w-0 break-words text-sm font-semibold text-foreground">{title}</strong>
                        <Badge>{active ? 'Active' : link.effectiveStatus}</Badge>
                      </div>
                      {url ? (
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="ml-[23px] inline-flex w-fit max-w-full items-center gap-1 break-all text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          {url} <ArrowUpRight size={13} aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="ml-[23px] text-sm muted" role="status">Preparing short URL…</span>
                      )}
                      <span className="ml-[23px] max-w-4xl break-all text-xs leading-relaxed muted">
                        {link.destination}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center justify-end gap-2 max-sm:ml-[23px] max-sm:justify-start">
                      {url && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-primary hover:bg-primary/10"
                          onClick={() => void copy(url)}
                          aria-label={`Copy short link for ${title}`}
                        >
                          <Copy size={15} aria-hidden="true" /> Copy
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </WorkspaceList>
      <Modal
        open={canEdit && (open || params.has('create'))}
        onOpenChange={(value) => (value ? setOpen(true) : close())}
        title={created ? 'Short link created' : 'Create link'}
      >
        {created ? (
          <div className="grid gap-4 py-2">
            <p className="m-0 text-sm muted">Your short link is ready to share.</p>
            {createdUrl ? (
              <div className="flex flex-wrap items-center gap-3 rounded-lg bg-primary/[0.06] px-4 py-3">
                <a href={createdUrl} target="_blank" rel="noreferrer" className="min-w-0 flex-1 break-all text-sm font-semibold text-primary underline-offset-4 hover:underline">
                  {createdUrl}
                </a>
                <Button onClick={() => void copy(createdUrl)}><Copy size={15} aria-hidden="true" /> Copy link</Button>
              </div>
            ) : (
              <p role="status" className="text-sm muted">Loading the short-link address…</p>
            )}
            {created.effectiveStatus !== 'ACTIVE' && <Badge>{created.effectiveStatus}</Badge>}
          </div>
        ) : (
          <SmartForm
            fields={[
              { name: 'title', label: 'Link title', required: true },
              { name: 'destination', label: 'Destination URL', type: 'url', required: true },
            ]}
            label="Shorten link"
            onSubmit={async (data) => {
              const response = await api.post<LinkRecord>('/links', data);
              setCreated(response.data);
            }}
          />
        )}
      </Modal>
    </>
  );
}
