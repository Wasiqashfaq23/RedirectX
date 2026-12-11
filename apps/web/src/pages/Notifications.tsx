import { useState } from 'react';
import { useData, useAction } from '../hooks/data';
import { api } from '../services/api';
import { PageHeader, Table, Loading, ErrorState } from '../components/common';
import { Button } from '../components/ui/button';
import type { Row } from '../types';
export function NotificationHistory() {
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const query = useData<Row[]>(`/notifications?page=${page}${category ? `&category=${category}` : ''}`);
  const action = useAction(
    ({ id, change }: { id: string; change: unknown }) => api.patch(`/notifications/${id}`, change),
    'Notification updated',
  );
  const readAll = useAction(() => api.post('/notifications/read-all'), 'All notifications marked read');
  return (
    <>
      <PageHeader
        title="Notifications"
        description="Your persistent account and workspace notification history."
        actions={
          <Button variant="outline" onClick={() => readAll.mutate()}>
            Mark all read
          </Button>
        }
      />
      <select
        aria-label="Notification category"
        value={category}
        onChange={(e) => {
          setCategory(e.target.value);
          setPage(1);
        }}
      >
        <option value="">All categories</option>
        {['links', 'health', 'team', 'approvals', 'security', 'developers', 'campaigns'].map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorState error={query.error} />
      ) : (
        <Table
          rows={query.data?.data ?? []}
          columns={[
            { key: 'title', label: 'Notification' },
            { key: 'body', label: 'Details' },
            { key: 'category', label: 'Category' },
            { key: 'createdAt', label: 'Date' },
            { key: 'readAt', label: 'Read' },
          ]}
          actions={(r) => (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => action.mutate({ id: r.id, change: { read: !r.readAt } })}
              >
                {r.readAt ? 'Mark unread' : 'Mark read'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => action.mutate({ id: r.id, change: { dismiss: true } })}
              >
                Dismiss
              </Button>
            </>
          )}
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
    </>
  );
}
