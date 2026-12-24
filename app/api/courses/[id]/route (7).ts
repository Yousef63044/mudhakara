import { assertSameOrigin, fail, ok, readBody, ApiError } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { deleteCourse, getCourse, updateCourse } from '@/lib/repo';
import { idParam, validateCourse } from '@/lib/validation';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    const course = await getCourse(user.id, idParam((await params).id));
    if (!course) throw new ApiError(404, 'المقرر غير موجود.');
    return ok({ course });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request, { params }: Ctx) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const id = idParam((await params).id);
    const input = validateCourse(await readBody(request));
    const course = await updateCourse(user.id, id, input);
    if (!course) throw new ApiError(404, 'المقرر غير موجود.');
    return ok({ course });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request, { params }: Ctx) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const removed = await deleteCourse(user.id, idParam((await params).id));
    if (!removed) throw new ApiError(404, 'المقرر غير موجود.');
    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
