import { assertSameOrigin, fail, ok, readBody } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { createAssignment, getAssignment, listAssignments } from '@/lib/repo';
import { validateAssignment } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const status = new URL(request.url).searchParams.get('status') ?? undefined;
    return ok({ assignments: await listAssignments(user.id, { status }) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const input = validateAssignment(await readBody(request));
    const created = await createAssignment(user.id, input);
    return ok({ assignment: created ? await getAssignment(user.id, created.id) : null }, 201);
  } catch (error) {
    return fail(error);
  }
}
