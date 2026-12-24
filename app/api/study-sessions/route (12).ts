import { assertSameOrigin, fail, ok, readBody } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { createStudySession, listStudySessions } from '@/lib/repo';
import { validateStudySession } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const url = new URL(request.url);
    const limit = Number(url.searchParams.get('limit') ?? 60);
    const courseId = url.searchParams.get('courseId');
    return ok({ sessions: await listStudySessions(user.id, { limit, courseId }) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const input = validateStudySession(await readBody(request));
    const created = await createStudySession(user.id, input);
    const sessions = created
      ? (await listStudySessions(user.id, { limit: 1, courseId: input.courseId ?? null })).filter((s) => s.id === created.id)
      : [];
    return ok({ session: sessions[0] ?? null }, 201);
  } catch (error) {
    return fail(error);
  }
}
