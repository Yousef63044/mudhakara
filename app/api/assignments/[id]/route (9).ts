import { assertSameOrigin, fail, ok, readBody, ApiError } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { deleteAssignment, setAssignmentStatus, updateAssignment } from '@/lib/repo';
import { idParam, validateAssignment } from '@/lib/validation';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

const STATUSES = ['todo', 'doing', 'done'] as const;
type Status = (typeof STATUSES)[number];

export async function PATCH(request: Request, { params }: Ctx) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const id = idParam((await params).id);
    const body = await readBody(request);

    // The board sends { status } only; the edit form sends the whole record.
    const keys = Object.keys(body);
    if (keys.length === 1 && keys[0] === 'status') {
      const status = body.status;
      if (typeof status !== 'string' || !STATUSES.includes(status as Status)) {
        throw new ApiError(422, 'حالة الواجب غير صحيحة.', { status: 'حالة غير معروفة.' });
      }
      const assignment = await setAssignmentStatus(user.id, id, status as Status);
      if (!assignment) throw new ApiError(404, 'الواجب غير موجود.');
      return ok({ assignment });
    }

    const assignment = await updateAssignment(user.id, id, validateAssignment(body));
    if (!assignment) throw new ApiError(404, 'الواجب غير موجود.');
    return ok({ assignment });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request, { params }: Ctx) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const removed = await deleteAssignment(user.id, idParam((await params).id));
    if (!removed) throw new ApiError(404, 'الواجب غير موجود.');
    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
