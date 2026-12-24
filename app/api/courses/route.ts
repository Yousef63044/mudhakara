import { assertSameOrigin, fail, ok, readBody } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { createCourse, getCourse, listCourses } from '@/lib/repo';
import { validateCourse } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const user = await requireUser();
    return ok({ courses: await listCourses(user.id) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const input = validateCourse(await readBody(request));
    const created = await createCourse(user.id, input);
    const course = created ? await getCourse(user.id, created.id) : null;
    return ok({ course }, 201);
  } catch (error) {
    return fail(error);
  }
}
