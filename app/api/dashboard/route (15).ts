import { fail, ok, clientTimezone } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { getDashboard } from '@/lib/repo';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    return ok(await getDashboard(user.id, clientTimezone(request)));
  } catch (error) {
    return fail(error);
  }
}
