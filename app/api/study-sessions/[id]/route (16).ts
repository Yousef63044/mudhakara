import { assertSameOrigin, fail, ok, ApiError } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { deleteStudySession } from '@/lib/repo';
import { idParam } from '@/lib/validation';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(request: Request, { params }: Ctx) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const removed = await deleteStudySession(user.id, idParam((await params).id));
    if (!removed) throw new ApiError(404, 'الجلسة غير موجودة.');
    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
