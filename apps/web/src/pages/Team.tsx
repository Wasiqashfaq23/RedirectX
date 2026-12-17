import { useState } from 'react';
import { useData, useAction, useMe } from '../hooks/data';
import { api } from '../services/api';
import { useApp } from '../stores/app';
import { PageHeader, Table, Loading, ErrorState, SmartForm, Confirm } from '../components/common';
import { Button } from '../components/ui/button';
import { Modal } from '../components/ui/dialog';
import type { Row } from '../types';
import './management.css';
export function Team() {
  const query = useData<{ members: Row[]; invitations: Row[] }>('/workspaces/current/members');
  const me = useMe();
  const workspaceId = useApp((s) => s.workspaceId);
  const role = me.data?.data.memberships.find((m) => m.workspace.id === workspaceId)?.role;
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Row>();
  const invite = useAction(
    (d: Record<string, unknown>) => api.post('/workspaces/current/invitations', d),
    'Invitation sent',
  );
  const update = useAction(
    (d: Record<string, unknown>) => api.patch(`/workspaces/current/members/${editing!.userId}`, d),
    'Role updated',
  );
  const canManage = ['OWNER', 'ADMIN'].includes(role ?? '');
  return (
    <div className="management-page">
      <PageHeader
        title="Team"
        description="Manage workspace membership and invitations."
        actions={canManage && <Button onClick={() => setOpen(true)}>Invite member</Button>}
      />
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorState error={query.error} />
      ) : (
        <>
          <h2 className="management-section-heading">Members</h2>
          <Table
            rows={query.data?.data.members ?? []}
            columns={[
              { key: 'user', label: 'Member' },
              { key: 'role', label: 'Role' },
              { key: 'createdAt', label: 'Joined' },
            ]}
            actions={(r) =>
              canManage &&
              r.role !== 'OWNER' &&
              (r.role !== 'ADMIN' || role === 'OWNER') && (
                <>
                  <Button variant="outline" size="sm" onClick={() => setEditing(r)}>
                    Change role
                  </Button>
                  <Confirm
                    title="Remove member?"
                    description="This user will lose access to workspace resources."
                    onConfirm={async () => {
                      await api.delete(`/workspaces/current/members/${r.userId}`);
                      await query.refetch();
                    }}
                  >
                    Remove
                  </Confirm>
                </>
              )
            }
          />
          <h2 className="management-section-heading section-gap">Pending invitations</h2>
          <Table
            rows={query.data?.data.invitations ?? []}
            columns={[
              { key: 'email', label: 'Email' },
              { key: 'role', label: 'Role' },
              { key: 'expiresAt', label: 'Expires' },
            ]}
            actions={(r) =>
              canManage && (
                <Confirm
                  title="Revoke invitation?"
                  description="The invitation link will no longer work."
                  onConfirm={async () => {
                    await api.delete(`/workspaces/current/invitations/${r.id}`);
                    await query.refetch();
                  }}
                >
                  Revoke
                </Confirm>
              )
            }
          />
        </>
      )}
      <details className="management-disclosure section-gap">
        <summary>Permissions</summary>
        <dl className="management-definition">
          <div>
            <dt>Owner</dt>
            <dd>Full access, ownership transfer, and deletion.</dd>
          </div>
          <div>
            <dt>Administrator</dt>
            <dd>
              Manage links, campaigns, members, domains, keys, and settings. Review moderation and audits.
            </dd>
          </div>
          <div>
            <dt>Editor</dt>
            <dd>Manage links, campaigns, QR codes, rules, experiments, and analytics.</dd>
          </div>
          <div>
            <dt>Viewer</dt>
            <dd>Read workspace resources and analytics.</dd>
          </div>
        </dl>
      </details>
      <div className="section-gap">
        {role !== 'OWNER' && (
          <Confirm
            title="Leave workspace?"
            description="You will need a new invitation to regain access."
            onConfirm={async () => {
              await api.post('/workspaces/current/leave');
              useApp.getState().setWorkspace('');
            }}
          >
            Leave workspace
          </Confirm>
        )}
      </div>
      <Modal
        open={open || !!editing}
        onOpenChange={(v) => {
          if (!v) {
            setOpen(false);
            setEditing(undefined);
          }
        }}
        title={editing ? 'Change role' : 'Invite member'}
      >
        <SmartForm
          fields={[
            ...(!editing
              ? [{ name: 'email', label: 'Email address', type: 'email' as const, required: true }]
              : []),
            {
              name: 'role',
              label: 'Role',
              type: 'select',
              required: true,
              options: (role === 'OWNER' ? ['ADMIN', 'EDITOR', 'VIEWER'] : ['EDITOR', 'VIEWER']).map((r) => ({
                value: r,
                label: r,
              })),
            },
          ]}
          initial={editing}
          pending={invite.isPending || update.isPending}
          onSubmit={async (d) => {
            if (editing) await update.mutateAsync(d);
            else await invite.mutateAsync(d);
            setOpen(false);
            setEditing(undefined);
          }}
        />
      </Modal>
    </div>
  );
}
