import { assertSameOrigin, fail, ok } from '@/lib/http';
import { createSession, isSecureRequest, sessionCookie } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { toPublicUser } from '@/lib/repo';
import { clientKey, rateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

// One-click tour: makes sure the demo student exists (with a seeded semester),
// signs the visitor in, and sends them to the dashboard. Nothing is created on
// anyone's behalf beyond this local demo account inside this app's own database.
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    rateLimit(`demo:${clientKey(request)}`, 20, 60_000);

    const db = await getDb();
    const core = await import('../../../../db/core.mjs');
    const seeded = (await core.seedDemo(db)) as {
      userId: string; email: string; password: string; seeded: boolean;
    };

    const user = await db.query(
      'select id, name, email, created_at from users where id = $1',
      [seeded.userId],
    );
    const row = user.rows[0] as { id: string; name: string; email: string; created_at: string };

    const { token, expiresAt } = await createSession(row.id, request.headers.get('user-agent'));
    const response = ok({
      user: toPublicUser(row),
      credentials: { email: seeded.email, password: seeded.password },
      seededNow: seeded.seeded,
    });
    response.cookies.set(sessionCookie(token, expiresAt, isSecureRequest(request)));
    return response;
  } catch (error) {
    return fail(error);
  }
}
