import { useState } from 'react';
import { Bell } from 'lucide-react';
import { useData, useAction } from '../hooks/data';
import { api } from '../services/api';
import { PageHeader, Loading, ErrorState, Empty } from '../components/common';
import { Button } from '../components/ui/button';
import type { Row } from '../types';
import './management.css';
export function NotificationHistory() {
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const query = useData<Row[]>(`/notifications?page=${page}${category ? `&category=${category}` : ''}`);
  const action = useAction(
    ({ id, change }: { id: string; change: unknown }) => api.patch(`/notifications/${id}`, change),
    'Notification updated',
  );
  const readAll = useAction(() => api.post('/notifications/read-all'), 'All notifications marked read');
  const notifications = query.data?.data ?? [];
  return (
    <div className="management-page">
      <PageHeader
        title="Notifications"
        description="Your persistent account and workspace notification history."
        actions={
          <Button variant="outline" onClick={() => readAll.mutate()}>
            Mark all read
          </Button>
        }
      />
      <div className="management-toolbar">
        <label htmlFor="notification-category">Category</label>
        <select
          id="notification-category"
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
      </div>
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorState error={query.error} />
      ) : notifications.length === 0 ? (
        <Empty title="No notifications" description="Updates in this category will appear here." />
      ) : (
        <ul className="notification-inbox">
          {notifications.map((notification) => (
            <li key={notification.id} className={notification.readAt ? '' : 'notification-unread'}>
              <span className="notification-symbol">
                <Bell size={18} aria-hidden="true" />
              </span>
              <div className="notification-summary">
                <div className="notification-meta">
                  <span>{String(notification.category)}</span>
                  <time dateTime={String(notification.createdAt)}>
                    {new Date(String(notification.createdAt)).toLocaleString()}
                  </time>
                  {!notification.readAt && <span className="notification-unread-label">Unread</span>}
                </div>
                <h2>{String(notification.title)}</h2>
                <p>{String(notification.body)}</p>
              </div>
              <div className="actions">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={action.isPending}
                  onClick={() =>
                    action.mutate({ id: notification.id, change: { read: !notification.readAt } })
                  }
                >
                  {notification.readAt ? 'Mark unread' : 'Mark read'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={action.isPending}
                  onClick={() => action.mutate({ id: notification.id, change: { dismiss: true } })}
                >
                  Dismiss
                </Button>
              </div>
            </li>
          ))}
        </ul>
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
    </div>
  );
}
