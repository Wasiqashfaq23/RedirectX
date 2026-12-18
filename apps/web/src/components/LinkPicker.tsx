import { useId, useState } from 'react';
import { useDebounced } from '../hooks/debounce';
import { useData } from '../hooks/data';
import type { LinkRecord } from '../types';
import { ErrorState, SmartForm } from './common';

export function LinkPicker({
  label,
  onPick,
  eligible,
}: {
  label: string;
  onPick: (link: LinkRecord) => Promise<void>;
  eligible?: (link: LinkRecord) => boolean;
}) {
  const searchId = useId();
  const [search, setSearch] = useState('');
  const term = useDebounced(search);
  const query = useData<LinkRecord[]>(`/links?limit=25&search=${encodeURIComponent(term)}`);
  const links = query.data?.data.filter((link) => eligible?.(link) ?? true) ?? [];
  return (
    <>
      <div className="field">
        <label htmlFor={searchId}>Find a link</label>
        <input
          id={searchId}
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      {query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : query.isPending || search !== term ? (
        <p role="status">Finding links…</p>
      ) : links.length === 0 ? (
        <p className="muted">No matching links. Create a link or try another search.</p>
      ) : (
        <SmartForm
          key={term}
          fields={[
            {
              name: 'linkId',
              label: 'Link',
              type: 'select',
              required: true,
              options: links.map((link) => ({ value: link.id, label: link.title || link.code })),
            },
          ]}
          label={label}
          onSubmit={async ({ linkId }) => {
            const link = links.find((item) => item.id === linkId);
            if (link) await onPick(link);
          }}
        />
      )}
    </>
  );
}
