import { NextResponse } from 'next/server';

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;

  constructor(status: number, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status, headers: { 'cache-control': 'no-store' } });
}

export function fail(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { error: { message: error.message, fields: error.fields ?? null } },
      { status: error.status, headers: { 'cache-control': 'no-store' } },
    );
  }
  console.error('[api] unhandled', error);
  return NextResponse.json(
    { error: { message: 'حدث خطأ غير متوقع، حاول مرة أخرى.', fields: null } },
    { status: 500 },
  );
}

export async function readBody(request: Request): Promise<Record<string, unknown>> {
  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new ApiError(415, 'يجب إرسال الطلب بصيغة JSON.');
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError(400, 'تعذّر قراءة الطلب.');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'صيغة الطلب غير صحيحة.');
  }
  return body as Record<string, unknown>;
}

// Cheap CSRF hardening for cookie-authenticated writes: a browser will always
// send Origin on a cross-site POST, so a mismatched Origin is rejected.
export function assertSameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return; // non-browser client (curl, tests)
  const host = request.headers.get('host');
  let originHost = '';
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new ApiError(403, 'طلب غير موثوق.');
  }
  if (host && originHost !== host) throw new ApiError(403, 'طلب من مصدر غير موثوق.');
}

export function clientTimezone(request: Request): string {
  const raw = request.headers.get('x-timezone') ?? '';
  return /^[A-Za-z]+\/[A-Za-z_+-]+$/.test(raw) && raw.length <= 64 ? raw : 'Africa/Cairo';
}
