import { useApp } from '../stores/app';
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code: string,
    public issues?: { fieldErrors?: Record<string, string[]> },
  ) {
    super(message);
  }
}
export type Envelope<T> = {
  data: T;
  meta?: { page?: number; limit?: number; total?: number; pages?: number; unread?: number };
  warnings?: string[];
};
export async function request<T>(path: string, options: RequestInit = {}): Promise<Envelope<T>> {
  const csrf = document.cookie
    .split('; ')
    .find((c) => c.startsWith('sl_csrf='))
    ?.slice(8);
  const response = await fetch(`/api/v1${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Workspace-Id': useApp.getState().workspaceId,
      ...(csrf ? { 'X-CSRF-Token': decodeURIComponent(csrf) } : {}),
      ...options.headers,
    },
  });
  const result = await response.json();
  if (!response.ok && response.status !== 207)
    throw new ApiError(
      response.status,
      (result.error?.message ?? 'Request failed') +
        (result.error?.issues?.fieldErrors
          ? ': ' +
            Object.entries(result.error.issues.fieldErrors as Record<string, string[]>)
              .map(([field, issues]) => `${field}: ${issues.join(', ')}`)
              .join('; ')
          : ''),
      result.error?.code ?? 'UNKNOWN',
      result.error?.issues,
    );
  return result;
}
export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown = {}) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) => request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: <T>(path: string, body: unknown = {}) =>
    request<T>(path, { method: 'DELETE', body: JSON.stringify(body) }),
};
export async function download(path: string, filename: string) {
  const res = await fetch(`/api/v1${path}`, {
    credentials: 'include',
    headers: { 'X-Workspace-Id': useApp.getState().workspaceId },
  });
  if (!res.ok) throw new Error('Export failed');
  const blob = await res.blob();
  saveBlob(blob, filename);
}
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
