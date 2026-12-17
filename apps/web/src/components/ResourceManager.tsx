import { useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { api } from '../services/api';
import { usePermission } from '../hooks/permissions';
import { useData, useAction } from '../hooks/data';
import { PageHeader, Loading, ErrorState, Table, SmartForm, Confirm, type Field } from './common';
import { Button } from './ui/button';
import { Modal } from './ui/dialog';
import type { Row } from '../types';
/** "API keys" -> "API key", "Webhooks" -> "webhook". Acronyms keep their case. */
const singular = (title: string) =>
  title
    .replace(/s$/, '')
    .split(' ')
    .map((w) => (/^[A-Z]{2,}$/.test(w) ? w : w.toLowerCase()))
    .join(' ');
export function ResourceManager({
  title,
  description,
  path,
  fields,
  columns,
  actions,
  children,
  allowDelete = true,
  allowEdit = true,
  allowCreate = true,
  createMethod = 'post',
  onSecret,
  createDefaults,
  nested = false,
}: {
  title: string;
  description: string;
  path: string;
  fields: Field[];
  columns: { key: string; label: string; render?: (r: Row) => ReactNode }[];
  actions?: (r: Row) => ReactNode;
  children?: ReactNode;
  allowDelete?: boolean;
  allowEdit?: boolean;
  allowCreate?: boolean;
  createMethod?: 'post' | 'put';
  onSecret?: (r: unknown) => void;
  createDefaults?: Record<string, unknown>;
  nested?: boolean;
}) {
  const canEdit = usePermission(
    path.includes('api-keys') || path.includes('webhooks') || path.includes('domains') ? 'ADMIN' : 'EDITOR',
  );
  const [page, setPage] = useState(1);
  const query = useData<Row[]>(`${path}${path.includes('?') ? '&' : '?'}page=${page}`);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Row>();
  const client = useQueryClient();
  const create = useAction((data: Record<string, unknown>) =>
    editing ? api.patch(`${path}/${editing.id}`, data) : api[createMethod](path, data),
  );
  const createButton = allowCreate && canEdit && (
    <Button
      onClick={() => {
        setEditing(undefined);
        setOpen(true);
      }}
    >
      <Plus size={16} />
      Create {singular(title)}
    </Button>
  );
  return (
    <>
      {nested ? (
        <header className="management-resource-heading">
          <div>
            <h2>{title}</h2>
            <p className="muted">{description}</p>
          </div>
          {createButton}
        </header>
      ) : (
        <PageHeader title={title} description={description} actions={createButton} />
      )}
      {children}
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : (
        <Table
          rows={query.data?.data ?? []}
          columns={columns}
          actions={(r) => (
            <>
              {actions?.(r)}
              {allowEdit && canEdit && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditing(r);
                    setOpen(true);
                  }}
                >
                  Edit
                </Button>
              )}
              {allowDelete && canEdit && (
                <Confirm
                  title={`Delete ${title.toLowerCase().replace(/s$/, '')}?`}
                  description="This operation removes this item. Review associated resources before continuing."
                  onConfirm={async () => {
                    await api.delete(`${path}/${r.id}`);
                    await client.invalidateQueries();
                  }}
                >
                  Delete
                </Confirm>
              )}
            </>
          )}
        />
      )}
      <div className="pagination">
        {query.data?.meta?.total !== undefined && (
          <>
            <span>{query.data.meta.total} items</span>
            <div className="actions">
              <Button variant="outline" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <span>Page {page}</span>
              <Button
                variant="outline"
                disabled={page * (query.data.meta.limit ?? 25) >= query.data.meta.total}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </>
        )}
      </div>
      <Modal open={open} onOpenChange={setOpen} title={`${editing ? 'Edit' : 'Create'} ${singular(title)}`}>
        <SmartForm
          key={editing?.id ?? 'create'}
          fields={fields}
          initial={editing ?? createDefaults}
          pending={create.isPending}
          onSubmit={async (data) => {
            const result = await create.mutateAsync(data);
            if (onSecret) onSecret(result);
            setOpen(false);
          }}
        />
      </Modal>
    </>
  );
}
