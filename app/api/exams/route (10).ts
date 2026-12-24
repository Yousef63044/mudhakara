import { assertSameOrigin, fail, ok, readBody } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { createExam, getExam, listExams } from '@/lib/repo';
import { validateExam } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const url = new URL(request.url);
    const exams = await listExams(user.id, {
      upcomingOnly: url.searchParams.get('upcoming') === '1',
      courseId: url.searchParams.get('courseId'),
    });
    return ok({ exams });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const input = validateExam(await readBody(request));
    const created = await createExam(user.id, input);
    return ok({ exam: created ? await getExam(user.id, created.id) : null }, 201);
  } catch (error) {
    return fail(error);
  }
}
