'use client';

import { useState } from 'react';
import { ApiError, apiDelete, apiPatch, apiPost } from '@/lib/api';
import { COURSE_COLORS } from '@/lib/palette';
import { formatDateShort, hoursLabel, minutesLabel, relativeDays } from '@/lib/format';
import { useApi } from '@/lib/use-api';
import type { Course } from '@/lib/types';
import { Modal } from '@/components/modal';
import { useToast } from '@/components/toast';
import { ConfirmDelete, EmptyState, Field, ProgressRing, Skeleton } from '@/components/ui';
import { IconBook, IconClipboard, IconEdit, IconExam, IconPlus } from '@/components/icons';

type FormState = {
  name: string; code: string; instructor: string; color: string;
  credits: string; semester: string; targetHours: string;
};

const EMPTY_FORM: FormState = {
  name: '', code: '', instructor: '', color: COURSE_COLORS[0], credits: '', semester: 'خريف 2026', targetHours: '',
};

export default function CoursesPage() {
  const { data, loading, error, reload } = useApi<{ courses: Course[] }>('/api/courses');
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const courses = data?.courses ?? [];

  function startCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, color: COURSE_COLORS[courses.length % COURSE_COLORS.length] });
    setFields({});
    setFormError(null);
    setOpen(true);
  }

  function startEdit(course: Course) {
    setEditing(course);
    setForm({
      name: course.name,
      code: course.code ?? '',
      instructor: course.instructor ?? '',
      color: course.color,
      credits: course.credits ? String(course.credits) : '',
      semester: course.semester ?? '',
      targetHours: course.targetHours ? String(course.targetHours) : '',
    });
    setFields({});
    setFormError(null);
    setOpen(true);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setFields({});
    setFormError(null);
    const payload = {
      name: form.name,
      code: form.code,
      instructor: form.instructor,
      color: form.color,
      credits: form.credits ? Number(form.credits) : null,
      semester: form.semester,
      targetHours: form.targetHours ? Number(form.targetHours) : 0,
    };
    try {
      if (editing) {
        await apiPatch(`/api/courses/${editing.id}`, payload);
        toast.push('تم تحديث المقرر.');
      } else {
        await apiPost('/api/courses', payload);
        toast.push('أُضيف المقرر إلى فصلك.');
      }
      setOpen(false);
      await reload();
    } catch (err) {
      if (err instanceof ApiError) {
        setFields(err.fields ?? {});
        setFormError(err.message);
      } else {
        setFormError('تعذّر الحفظ. تحقّق من الاتصال.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function remove(course: Course) {
    try {
      await apiDelete(`/api/courses/${course.id}`);
      toast.push('حُذف المقرر.');
      await reload();
    } catch {
      toast.push('تعذّر حذف المقرر.', 'error');
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h2>مقررات الفصل</h2>
          <p className="muted small">
            {courses.length > 0
              ? `${courses.length} مقررات · ${hoursLabel(courses.reduce((sum, course) => sum + course.loggedMinutes, 0))} ساعة مسجّلة`
              : 'أضف مقرراتك لتبدأ المتابعة.'}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={startCreate}>
          <IconPlus size={17} />
          إضافة مقرر
        </button>
      </header>

      {loading && !data ? (
        <div className="course-grid">
          {[0, 1, 2].map((key) => (
            <div className="card card-pad" key={key} style={{ minHeight: 210 }}>
              <Skeleton height={14} width={70} />
              <div style={{ height: 14 }} />
              <Skeleton height={24} width="75%" />
              <div style={{ height: 28 }} />
              <Skeleton height={70} />
            </div>
          ))}
        </div>
      ) : error ? (
        <EmptyState
          icon={<IconBook size={26} />}
          title="تعذّر تحميل المقررات"
          text={error}
          action={<button type="button" className="btn btn-primary" onClick={() => reload()}>إعادة المحاولة</button>}
        />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={<IconBook size={26} />}
          title="لا مقررات بعد"
          text="ابدأ بمقرر واحد. يمكنك إضافة الكود واسم الأستاذ والساعات المستهدفة لاحقًا."
          action={<button type="button" className="btn btn-primary" onClick={startCreate}><IconPlus size={16} /> إضافة مقرر</button>}
        />
      ) : (
        <div className="course-grid">
          {courses.map((course) => {
            const target = course.targetHours * 60;
            return (
              <article className="course-card card" key={course.id} style={{ ['--course-color' as string]: course.color }}>
                <span className="course-stripe" />
                <div className="course-body">
                  <div className="between" style={{ alignItems: 'flex-start' }}>
                    <div className="grow">
                      <h3 className="truncate">{course.name}</h3>
                      <p className="tiny muted">
                        {course.code ? <span className="num">{course.code}</span> : 'بدون كود'}
                        {course.instructor ? ` · ${course.instructor}` : ''}
                      </p>
                    </div>
                    <div className="course-actions">
                      <button type="button" className="icon-btn" onClick={() => startEdit(course)} aria-label={`تعديل ${course.name}`}>
                        <IconEdit size={17} />
                      </button>
                      <ConfirmDelete onConfirm={() => remove(course)} label={`حذف ${course.name}`} />
                    </div>
                  </div>

                  <div className="course-mid">
                    <ProgressRing
                      value={course.loggedMinutes}
                      max={target > 0 ? target : Math.max(course.loggedMinutes, 600)}
                      color={course.color}
                      size={72}
                      label={target > 0 ? `${Math.min(999, Math.round((course.loggedMinutes / target) * 100))}%` : `${hoursLabel(course.loggedMinutes)}س`}
                    />
                    <dl className="course-stats">
                      <div>
                        <dt>مسجّل</dt>
                        <dd className="num">{minutesLabel(course.loggedMinutes)}</dd>
                      </div>
                      <div>
                        <dt>المستهدف</dt>
                        <dd className="num">{course.targetHours > 0 ? `${hoursLabel(target)} س` : '—'}</dd>
                      </div>
                      <div>
                        <dt>جلسات</dt>
                        <dd className="num">{course.sessionCount}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="course-foot">
                    <span className="chip">
                      <IconClipboard size={13} />
                      {course.openAssignments} واجب مفتوح
                    </span>
                    <span className="chip">
                      <IconExam size={13} />
                      {course.nextExamAt ? relativeDays(course.nextExamAt) : 'لا امتحان'}
                    </span>
                    {course.credits ? <span className="chip num">{course.credits} ساعات معتمدة</span> : null}
                  </div>

                  {course.semester ? (
                    <p className="tiny muted" style={{ marginTop: 10 }}>{course.semester} · أُضيف {formatDateShort(course.createdAt)}</p>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'تعديل المقرر' : 'مقرر جديد'}
        description="اللون يساعدك على تمييز المقرر في لوحة الواجبات والرسوم."
        footer={
          <div className="row gap-10" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn" onClick={() => setOpen(false)}>إلغاء</button>
            <button type="submit" form="course-form" className="btn btn-primary" disabled={busy}>
              {busy ? 'جارٍ الحفظ…' : editing ? 'حفظ التعديلات' : 'إضافة المقرر'}
            </button>
          </div>
        }
      >
        <form id="course-form" className="form-grid" onSubmit={save} noValidate>
          <Field label="اسم المقرر" error={fields.name} htmlFor="course-name">
            <input
              id="course-name"
              className="input"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="هياكل البيانات والخوارزميات"
              aria-invalid={Boolean(fields.name)}
              required
            />
          </Field>

          <div className="form-row">
            <Field label="كود المقرر" error={fields.code} htmlFor="course-code">
              <input
                id="course-code"
                className="input"
                dir="ltr"
                value={form.code}
                onChange={(event) => setForm({ ...form, code: event.target.value })}
                placeholder="CS201"
              />
            </Field>
            <Field label="اسم الأستاذ" error={fields.instructor} htmlFor="course-instructor">
              <input
                id="course-instructor"
                className="input"
                value={form.instructor}
                onChange={(event) => setForm({ ...form, instructor: event.target.value })}
                placeholder="د. هبة الشريف"
              />
            </Field>
          </div>

          <div className="form-row">
            <Field label="الساعات المعتمدة" error={fields.credits} htmlFor="course-credits">
              <input
                id="course-credits"
                className="input num"
                type="number"
                min={1}
                max={12}
                value={form.credits}
                onChange={(event) => setForm({ ...form, credits: event.target.value })}
                placeholder="3"
              />
            </Field>
            <Field label="الساعات المستهدفة للفصل" error={fields.targetHours} hint="كم ساعة تريد أن تذاكر هذا المقرر؟" htmlFor="course-target">
              <input
                id="course-target"
                className="input num"
                type="number"
                min={0}
                max={1000}
                step="0.5"
                value={form.targetHours}
                onChange={(event) => setForm({ ...form, targetHours: event.target.value })}
                placeholder="60"
              />
            </Field>
          </div>

          <Field label="الفصل الدراسي" error={fields.semester} htmlFor="course-semester">
            <input
              id="course-semester"
              className="input"
              value={form.semester}
              onChange={(event) => setForm({ ...form, semester: event.target.value })}
              placeholder="خريف 2026"
            />
          </Field>

          <Field label="اللون" error={fields.color}>
            <div className="swatches" role="radiogroup" aria-label="لون المقرر">
              {COURSE_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  role="radio"
                  aria-checked={form.color === color}
                  aria-label={`لون ${color}`}
                  className={`swatch${form.color === color ? ' selected' : ''}`}
                  style={{ background: color }}
                  onClick={() => setForm({ ...form, color })}
                />
              ))}
            </div>
          </Field>

          {formError ? <div className="form-alert" role="alert">{formError}</div> : null}
        </form>
      </Modal>
    </div>
  );
}
