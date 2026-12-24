import { assertSameOrigin, fail, ok, readBody, ApiError } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { deleteExam, getExam, updateExam } from '@/lib/repo';
import { idParam, validateExam } from '@/lib/validation';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Ctx) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const id = idParam((await params).id);
    const input = validateExam(await readBody(request));
    const exam = await updateExam(user.id, id, input);
    if (!exam) throw new ApiError(404, 'الامتحان غير موجود.');
    return ok({ exam });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request, { params }: Ctx) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const removed = await deleteExam(user.id, idParam((await params).id));
    if (!removed) throw new ApiError(404, 'الامتحان غير موجود.');
    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
