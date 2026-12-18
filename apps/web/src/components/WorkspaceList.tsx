import { useState, type ReactNode } from 'react';
import { useData } from '../hooks/data';
import { Button } from './ui/button';
import { Empty, ErrorState, Loading } from './common';

export function WorkspaceList<T>({
  path,
  empty,
  children,
  paginated = false,
}: {
  path: string;
  empty: string;
  children: (items: T[]) => ReactNode;
  paginated?: boolean;
}) {
  const [page, setPage] = useState(1);
  const query = useData<T[]>(paginated ? `${path}${path.includes('?') ? '&' : '?'}page=${page}` : path);
  if (query.isPending) return <Loading />;
  if (query.isError) return <ErrorState error={query.error} retry={() => void query.refetch()} />;
  const { data, meta } = query.data;
  const hasNext = page * (meta?.limit ?? 25) < (meta?.total ?? data.length);
  return (
    <>
      {data.length ? children(data) : <Empty title={empty} description="New items will appear here." />}
      {(page > 1 || hasNext) && (
        <div className="pagination">
          <Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <span>Page {page}</span>
          <Button variant="outline" disabled={!hasNext} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      )}
    </>
  );
}
