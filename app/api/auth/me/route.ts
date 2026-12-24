import { fail, ok } from '@/lib/http';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const user = await getSessionUser();
    return ok({
      user: user ? { id: user.id, name: user.name, email: user.email, createdAt: user.created_at } : null,
    });
  } catch (error) {
    return fail(error);
  }
}
