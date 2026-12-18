import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Link2, Plus } from 'lucide-react';
import { PageHeader, SmartForm } from '../components/common';
import { LinkPicker } from '../components/LinkPicker';
import { WorkspaceList } from '../components/WorkspaceList';
import { Button } from '../components/ui/button';
import { Modal } from '../components/ui/dialog';
import { usePermission } from '../hooks/permissions';
import { api } from '../services/api';

type Campaign = { id: string; name: string; _count: { links: number } };

export function Campaigns() {
  const canEdit = usePermission();
  const [creating, setCreating] = useState(false);
  const [campaign, setCampaign] = useState<Campaign>();
  return (
    <>
      <PageHeader
        title="Campaigns"
        description="Group related links and review their combined performance."
        actions={
          canEdit && (
            <Button onClick={() => setCreating(true)}>
              <Plus size={16} /> Create campaign
            </Button>
          )
        }
      />
      <WorkspaceList<Campaign> path="/campaigns" empty="No campaigns yet" paginated>
        {(items) => (
          <ul className="m-0 list-none divide-y divide-border p-0" aria-label="Campaigns">
            {items.map((item) => (
              <li
                key={item.id}
                className="group grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-3 py-4 transition-colors hover:bg-primary/[0.035] focus-within:bg-primary/[0.035] max-sm:grid-cols-1"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 text-primary" aria-hidden="true"><Link2 size={17} /></span>
                  <div className="grid min-w-0 gap-1">
                    <strong className="break-words text-sm font-semibold text-foreground">{item.name}</strong>
                    <span className="text-xs muted">
                      {item._count.links} {item._count.links === 1 ? 'link' : 'links'} in this campaign
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-1 max-sm:ml-7 max-sm:justify-start">
                  {canEdit && (
                    <Button variant="ghost" size="sm" className="text-primary hover:bg-primary/10" onClick={() => setCampaign(item)}>
                      <Plus size={15} aria-hidden="true" /> Add link
                    </Button>
                  )}
                  <Button asChild variant="ghost" size="sm">
                    <Link to={`/app/analytics?campaignId=${item.id}`} className="muted hover:text-primary">
                      View analytics <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </WorkspaceList>
      <Modal open={creating} onOpenChange={setCreating} title="Create campaign">
        <SmartForm
          fields={[{ name: 'name', label: 'Campaign name', required: true }]}
          label="Save campaign"
          onSubmit={async (data) => {
            await api.post('/campaigns', { ...data, status: 'ACTIVE' });
            setCreating(false);
          }}
        />
      </Modal>
      <Modal open={!!campaign} onOpenChange={(value) => !value && setCampaign(undefined)} title="Add a link">
        {campaign && (
          <LinkPicker
            label="Add to campaign"
            eligible={(link) => !link.campaignId}
            onPick={async (link) => {
              await api.put(`/campaigns/${campaign.id}/links`, { linkIds: [link.id] });
              setCampaign(undefined);
            }}
          />
        )}
      </Modal>
    </>
  );
}
