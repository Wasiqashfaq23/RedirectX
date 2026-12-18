import { useEffect, useState, useId, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../services/api';
import { useForm } from 'react-hook-form';
import { AlertCircle, Inbox, LoaderCircle } from 'lucide-react';
import { Button } from './ui/button';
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
export type Field = {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'password' | 'textarea' | 'select' | 'checkbox' | 'url';
  required?: boolean;
  options?: { value: string; label: string }[];
  hint?: string;
};
export function SmartForm({
  fields,
  initial = {},
  onSubmit,
  pending = false,
  clearOnSuccess = false,
  label = 'Save',
}: {
  fields: Field[];
  initial?: Record<string, unknown>;
  onSubmit: (data: Record<string, unknown>) => Promise<unknown> | void;
  pending?: boolean;
  clearOnSuccess?: boolean;
  label?: string;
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
      fields.map((field) => [
        field.name,
        initial[field.name] ??
          (field.type === 'checkbox'
            ? false
            : field.type === 'select' && field.required
              ? (field.options?.[0]?.value ?? '')
              : ''),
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
          const data = Object.fromEntries(
            fields
              .map((field) => [field, values[field.name]] as const)
              .filter(([field, value]) => value !== undefined && (field.required || value !== ''))
              .map(([field, value]) => [field.name, value]),
          );
          await onSubmit(data);
          reset(clearOnSuccess ? undefined : values);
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
          {field.type === 'select' ? (
            <select
              id={`${formId}-${field.name}`}
              {...register(field.name, { required: field.required })}
            >
              {!field.required && <option value="">None</option>}
              {field.options?.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          ) : field.type === 'textarea' ? (
            <textarea
              id={`${formId}-${field.name}`}
              rows={3}
              {...register(field.name, { required: field.required })}
            />
          ) : (
            <input
              id={`${formId}-${field.name}`}
              type={field.type ?? 'text'}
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
