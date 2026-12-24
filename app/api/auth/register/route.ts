import { assertSameOrigin, fail, ok, readBody, ApiError } from '@/lib/http';
import { createSession, hashPassword, isSecureRequest, sessionCookie } from '@/lib/auth';
import { createUser, findUserByEmail, toPublicUser } from '@/lib/repo';
import { validateRegister } from '@/lib/validation';
import { clientKey, rateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    rateLimit(`register:${clientKey(request)}`, 10, 60_000);
    const body = await readBody(request);
    const { name, email, password } = validateRegister(body);

    if (await findUserByEmail(email)) {
      throw new ApiError(409, 'هذا البريد مسجّل بالفعل.', { email: 'هذا البريد مسجّل بالفعل، جرّب تسجيل الدخول.' });
    }

    const user = await createUser(name, email, hashPassword(password));
    if (!user) throw new ApiError(500, 'تعذّر إنشاء الحساب.');

    const { token, expiresAt } = await createSession(user.id, request.headers.get('user-agent'));
    const response = ok({ user: toPublicUser(user) }, 201);
    response.cookies.set(sessionCookie(token, expiresAt, isSecureRequest(request)));
    return response;
  } catch (error) {
    return fail(error);
  }
}
