import { cookies } from 'next/headers';
import { ApiError } from './http';
import { query, queryOne } from './db';
// eslint-disable-next-line import/extensions
import { hashPassword, verifyPassword, randomToken, sha256 } from './password.mjs';

export const SESSION_COOKIE = 'mudhakara_session';
const SESSION_DAYS = 30;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  created_at: string;
};

export { hashPassword, verifyPassword };

export async function createSession(userId: string, userAgent: string | null) {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await query(
    'insert into sessions (user_id, token_hash, user_agent, expires_at) values ($1, $2, $3, $4)',
    [userId, sha256(token), userAgent?.slice(0, 300) ?? null, expiresAt.toISOString()],
  );
  return { token, expiresAt };
}

export function isSecureRequest(request: Request) {
  const proto = request.headers.get('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim() === 'https';
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return process.env.NODE_ENV === 'production';
  }
}

export function sessionCookie(token: string, expiresAt: Date, secure: boolean) {
  return {
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure,
    path: '/',
    expires: expiresAt,
  };
}

export function clearedCookie(secure: boolean) {
  return {
    name: SESSION_COOKIE,
    value: '',
    httpOnly: true,
    sameSite: 'lax' as const,
    secure,
    path: '/',
    maxAge: 0,
  };
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = await queryOne<SessionUser>(
    `select u.id, u.name, u.email, u.created_at
       from sessions s
       join users u on u.id = s.user_id
      where s.token_hash = $1 and s.expires_at > now()`,
    [sha256(token)],
  );
  return row ?? null;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new ApiError(401, 'يجب تسجيل الدخول أولًا.');
  return user;
}

export async function destroyCurrentSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await query('delete from sessions where token_hash = $1', [sha256(token)]);
}
