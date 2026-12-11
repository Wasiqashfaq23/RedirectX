import { useEffect, useState, useId, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../services/api';
import { useForm } from 'react-hook-form';
import { AlertCircle, Inbox, LoaderCircle } from 'lucide-react';
import { Button } from './ui/button';
import { Modal } from './ui/dialog';
import { display, localDateInput } from '../lib/utils';
import type { Row } from '../types';
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </div>
      <div className="actions">{actions}</div>
    </header>
  );
}
export function Loading() {
  return (
    <div className="skeleton-grid" aria-label="Loading" role="status">
      {[1, 2, 3].map((x) => (
        <div key={x} className="skeleton" />
      ))}
    </div>
  );
}
export function ErrorState({ error, retry }: { error: Error; retry?: () => void }) {
  return (
    <div className="empty" role="alert">
      <AlertCircle />
      <h2>Something went wrong</h2>
      <p>{error.message}</p>
      {retry && (
        <Button variant="outline" onClick={retry}>
          Try again
        </Button>
      )}
    </div>
  );
}
export function Empty({
  title = 'Nothing here yet',
  description = 'There are no records to show yet.',
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="empty">
      <Inbox />
      <h2>{title}</h2>
      <p className="muted">{description}</p>
    </div>
  );
}
export function Badge({ children }: { children: ReactNode }) {
  return <span className={`badge badge-${String(children).toLowerCase()}`}>{children}</span>;
}
export function Table({
  rows,
  columns,
  actions,
}: {
  rows: Row[];
  columns: { key: string; label: string; render?: (row: Row) => ReactNode }[];
  actions?: (row: Row) => ReactNode;
}) {
  if (!rows.length) return <Empty />;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key}>{c.label}</th>
            ))}
            {actions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map((c) => (
                <td key={c.key}>
                  {c.render ? (
                    c.render(row)
                  ) : (
                    <span className="truncate" title={display(row[c.key])}>
                      {display(row[c.key])}
                    </span>
                  )}
                </td>
              ))}
              {actions && (
                <td>
                  <div className="row-actions">{actions(row)}</div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export type Field = {
  name: string;
  label: string;
  type?:
    | 'text'
    | 'email'
    | 'password'
    | 'number'
    | 'textarea'
    | 'select'
    | 'multiselect'
    | 'checkbox'
    | 'datetime-local'
    | 'color'
    | 'url'
    | 'list'
    | 'json';
  required?: boolean;
  nullable?: boolean;
  options?: { value: string; label: string }[];
  hint?: string;
  min?: number;
  max?: number;
};
export function SmartForm({
  fields,
  initial = {},
  onSubmit,
  pending = false,
  label = 'Save',
  children,
}: {
  fields: Field[];
  initial?: Record<string, unknown>;
  onSubmit: (data: Record<string, unknown>) => Promise<unknown> | void;
  pending?: boolean;
  label?: string;
  children?: ReactNode;
}) {
  const formId = useId();
  const client = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
    reset,
    setError: setFieldError,
  } = useForm<Record<string, unknown>>({
    defaultValues: Object.fromEntries(
      fields.map((f) => [
        f.name,
        f.type === 'list'
          ? Array.isArray(initial[f.name])
            ? (initial[f.name] as unknown[]).join(', ')
            : (initial[f.name] ?? '')
          : f.type === 'multiselect'
            ? (initial[f.name] ?? [])
            : f.type === 'json'
              ? JSON.stringify(initial[f.name] ?? {}, null, 2)
              : f.type === 'datetime-local' && initial[f.name]
                ? localDateInput(initial[f.name])
                : (initial[f.name] ??
                  (f.type === 'checkbox'
                    ? false
                    : f.type === 'color'
                      ? '#2563eb'
                      : f.type === 'select' && f.required
                        ? (f.options?.[0]?.value ?? '')
                        : '')),
      ]),
    ),
  });
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);
  return (
    <form
      className="form"
      data-dirty={isDirty}
      onSubmit={handleSubmit(async (values) => {
        try {
          setError('');
          setSaved(false);
          const data = { ...values };
          for (const f of fields) {
            if (f.type === 'list')
              data[f.name] = String(data[f.name] ?? '')
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean);
            if (f.type === 'json') data[f.name] = JSON.parse(String(data[f.name] || '{}'));
            if (f.type === 'number') data[f.name] = data[f.name] === '' ? undefined : Number(data[f.name]);
            if (f.type === 'datetime-local')
              data[f.name] = data[f.name] ? new Date(String(data[f.name])).toISOString() : null;
          }
          for (const f of fields) {
            if (f.nullable && data[f.name] === '') data[f.name] = null;
            if (!f.required && data[f.name] === '' && f.type !== 'checkbox') delete data[f.name];
            if (data[f.name] === undefined) delete data[f.name];
          }
          await onSubmit(data);
          reset(values);
          setSaved(true);
          await client.invalidateQueries();
        } catch (e) {
          if (e instanceof ApiError && e.issues?.fieldErrors)
            for (const [field, messages] of Object.entries(e.issues.fieldErrors))
              setFieldError(field, { message: messages.join(', ') });
          setError(e instanceof Error ? e.message : 'Could not save changes');
        }
      })}
    >
      {fields.map((field) => (
        <div key={field.name} className={`field ${field.type === 'checkbox' ? 'field-checkbox' : ''}`}>
          <label htmlFor={`${formId}-${field.name}`}>
            {field.label}
            {field.required ? ' *' : ''}
          </label>
          {field.type === 'select' || field.type === 'multiselect' ? (
            <select
              multiple={field.type === 'multiselect'}
              id={`${formId}-${field.name}`}
              {...register(field.name, { required: field.required })}
            >
              {!field.required && field.type !== 'multiselect' && <option value="">None</option>}
              {field.options?.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          ) : field.type === 'textarea' || field.type === 'json' ? (
            <textarea
              id={`${formId}-${field.name}`}
              rows={field.type === 'json' ? 6 : 3}
              {...register(field.name, { required: field.required })}
            />
          ) : (
            <input
              id={`${formId}-${field.name}`}
              type={['list', undefined].includes(field.type) ? 'text' : field.type}
              min={field.min}
              max={field.max}
              {...register(field.name, { required: field.required })}
              aria-invalid={!!errors[field.name]}
            />
          )}{' '}
          {field.hint && <small className="muted">{field.hint}</small>}
          {errors[field.name] && (
            <small className="error">{String(errors[field.name]?.message || 'This field is required')}</small>
          )}
        </div>
      ))}
      {children}
      {saved && (
        <p role="status" className="muted">
          {label === 'Save' ? 'Changes saved.' : 'Request completed.'}
        </p>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending || isSubmitting}>
        {(pending || isSubmitting) && <LoaderCircle size={16} className="spin" />}
        {pending || isSubmitting ? 'Saving…' : label}
      </Button>
    </form>
  );
}
export function Confirm({
  title,
  description,
  onConfirm,
  children,
}: {
  title: string;
  description: string;
  onConfirm: () => Promise<unknown>;
  children: ReactNode;
}) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        {children}
      </Button>
      <Modal open={open} onOpenChange={setOpen} title={title} description={description}>
        {error && <p className="error">{error}</p>}
        <div className="actions">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={async () => {
              setPending(true);
              try {
                await onConfirm();
                await client.invalidateQueries();
                setOpen(false);
              } catch (e) {
                setError(e instanceof Error ? e.message : 'Action failed');
              } finally {
                setPending(false);
              }
            }}
          >
            {pending ? 'Working…' : 'Confirm'}
          </Button>
        </div>
      </Modal>
    </>
  );
}
