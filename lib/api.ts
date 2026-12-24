// Browser-side API client. Every page reads and writes through this, which is
// why the same rules (JSON, credentials, timezone header) apply everywhere.
export class ApiError extends Error {
  status: number;
  fields: Record<string, string> | null;

  constructor(status: number, message: string, fields: Record<string, string> | null = null) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

function timezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo';
  } catch {
    return 'Africa/Cairo';
  }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const method = init.method ?? 'GET';
  const headers: Record<string, string> = { 'x-timezone': timezone() };
  if (init.body !== undefined) headers['content-type'] = 'application/json';

  const response = await fetch(path, {
    method,
    headers,
    credentials: 'same-origin',
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: 'no-store',
  });

  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const message = payload?.error?.message ?? 'حدث خطأ غير متوقع.';
    throw new ApiError(response.status, message, payload?.error?.fields ?? null);
  }
  return payload as T;
}

export const apiGet = <T>(path: string) => api<T>(path);
export const apiPost = <T>(path: string, body?: unknown) => api<T>(path, { method: 'POST', body: body ?? {} });
export const apiPatch = <T>(path: string, body: unknown) => api<T>(path, { method: 'PATCH', body });
export const apiDelete = <T>(path: string) => api<T>(path, { method: 'DELETE' });
