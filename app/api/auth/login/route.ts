import { assertSameOrigin, fail, ok, readBody, ApiError } from '@/lib/http';
import { createSession, isSecureRequest, sessionCookie, verifyPassword } from '@/lib/auth';
import { findUserByEmail, toPublicUser } from '@/lib/repo';
import { validateLogin } from '@/lib/validation';
import { clientKey, rateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readBody(request);
    const { email, password } = validateLogin(body);
    rateLimit(`login:${clientKey(request)}:${email}`, 8, 60_000);

    const user = await findUserByEmail(email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      throw new ApiError(401, 'البريد الإلكتروني أو كلمة المرور غير صحيحة.');
    }

    const { token, expiresAt } = await createSession(user.id, request.headers.get('user-agent'));
    const response = ok({ user: toPublicUser({ ...user, created_at: new Date().toISOString() }) });
    response.cookies.set(sessionCookie(token, expiresAt, isSecureRequest(request)));
    return response;
  } catch (error) {
    return fail(error);
  }
}
