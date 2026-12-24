import { assertSameOrigin, fail, ok } from '@/lib/http';
import { clearedCookie, destroyCurrentSession, isSecureRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await destroyCurrentSession();
    const response = ok({ ok: true });
    response.cookies.set(clearedCookie(isSecureRequest(request)));
    return response;
  } catch (error) {
    return fail(error);
  }
}
