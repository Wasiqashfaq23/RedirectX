import { useState } from 'react';
import { useData } from '../hooks/data';
import { Table, Loading, ErrorState } from '../components/common';
import { Button } from '../components/ui/button';
import type { Row } from '../types';
export function HealthHistory({ linkId }: { linkId: string }) {
  const [page, setPage] = useState(1);
  const query = useData<Row[]>(`/links/${linkId}/health-history?page=${page}`);
  return (
    <section className="section-gap">
      <h2>Health check history</h2>
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorState error={query.error} />
      ) : (
        <>
          <Table
            rows={query.data?.data ?? []}
            columns={[
              { key: 'checkedAt', label: 'Checked' },
              { key: 'status', label: 'Health' },
              { key: 'httpStatus', label: 'HTTP status' },
              { key: 'latencyMs', label: 'Latency (ms)' },
              { key: 'error', label: 'Failure details' },
            ]}
          />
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
      )}
    </section>
  );
}
