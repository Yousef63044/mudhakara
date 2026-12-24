'use client';

import { useMemo, useState } from 'react';
import { ApiError, apiDelete, apiPatch, apiPost } from '@/lib/api';
import {
  formatDate, formatMonthShort, formatTime, fromLocalInputValue, relativeDays, toLocalInputValue,
} from '@/lib/format';
import { useApi } from '@/lib/use-api';
import type { Course, Exam } from '@/lib/types';
import { Countdown } from '@/components/countdown';
import { Modal } from '@/components/modal';
import { useToast } from '@/components/toast';
import { ConfirmDelete, EmptyState, Field, Skeleton } from '@/components/ui';
import { IconEdit, IconExam, IconPlus } from '@/components/icons';

type FormState = {
  title: string; courseId: string; examAt: string; durationMinutes: string;
  location: string; weight: string; notes: string;
};

function defaultForm(courseId = ''): FormState {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  date.setHours(10, 0, 0, 0);
  return { title: '', courseId, examAt: toLocalInputValue(date), durationMinutes: '90', location: '', weight: '', notes: '' };
}

export default function ExamsPage() {
  const examsApi = useApi<{ exams: Exam[] }>('/api/exams');
  const coursesApi = useApi<{ courses: Course[] }>('/api/courses');
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Exam | null>(null);
  const [form, setForm] = useState<FormState>(defaultForm());
  const [fields, setFields] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const courses = coursesApi.data?.courses ?? [];
  const exams = examsApi.data?.exams ?? [];

  const { upcoming, past } = useMemo(() => {
    const now = Date.now();
    return {
      upcoming: exams.filter((exam) => new Date(exam.examAt).getTime() >= now),
      past: exams.filter((exam) => new Date(exam.examAt).getTime() < now).reverse(),
    };
  }, [exams]);

  const grouped = useMemo(() => {
    const groups: { label: string; exams: Exam[] }[] = [];
    for (const exam of upcoming) {
      const label = formatDate(exam.examAt, { month: 'long', year: 'numeric' });
      const last = groups[groups.length - 1];
      if (last && last.label === label) last.exams.push(exam);
      else groups.push({ label, exams: [exam] });
    }
    return groups;
  }, [upcoming]);

  function startCreate() {
    setEditing(null);
    setForm(defaultForm(courses[0]?.id ?? ''));
    setFields({});
    setFormError(null);
    setOpen(true);
  }

  function startEdit(exam: Exam) {
    setEditing(exam);
    setForm({
      title: exam.title,
      courseId: exam.courseId ?? '',
      examAt: toLocalInputValue(exam.examAt),
      durationMinutes: exam.durationMinutes ? String(exam.durationMinutes) : '',
      location: exam.location ?? '',
      weight: exam.weight !== null ? String(exam.weight) : '',
      notes: exam.notes ?? '',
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
    const examAt = fromLocalInputValue(form.examAt);
    if (!examAt) {
      setFields({ examAt: 'اختر موعدًا صحيحًا.' });
      setBusy(false);
      return;
    }
    const payload = {
      title: form.title,
      courseId: form.courseId || null,
      examAt,
      durationMinutes: form.durationMinutes ? Number(form.durationMinutes) : null,
      location: form.location,
      weight: form.weight ? Number(form.weight) : null,
      notes: form.notes,
    };
    try {
      if (editing) {
        await apiPatch(`/api/exams/${editing.id}`, payload);
        toast.push('تم تحديث الامتحان.');
      } else {
        await apiPost('/api/exams', payload);
        toast.push('أُضيف الامتحان إلى التقويم.');
      }
      setOpen(false);
      await Promise.all([examsApi.reload(), coursesApi.reload()]);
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

  async function remove(exam: Exam) {
    try {
      await apiDelete(`/api/exams/${exam.id}`);
      toast.push('حُذف الامتحان.');
      await examsApi.reload();
    } catch {
      toast.push('تعذّر الحذف.', 'error');
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h2>الامتحانات</h2>
          <p className="muted small">
            {upcoming.length > 0 ? `${upcoming.length} امتحانات قادمة` : 'لا امتحانات قادمة'}
            {past.length > 0 ? ` · ${past.length} سابقة` : ''}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={startCreate}>
          <IconPlus size={17} />
          إضافة امتحان
        </button>
      </header>

      {examsApi.loading && !examsApi.data ? (
        <div className="stack gap-12">
          {[0, 1, 2].map((key) => (
            <div className="card card-pad" key={key} style={{ minHeight: 92 }}>
              <Skeleton height={18} width="40%" />
              <div style={{ height: 12 }} />
              <Skeleton height={13} width="65%" />
            </div>
          ))}
        </div>
      ) : examsApi.error ? (
        <EmptyState
          icon={<IconExam size={26} />}
          title="تعذّر تحميل الامتحانات"
          text={examsApi.error}
          action={<button type="button" className="btn btn-primary" onClick={() => examsApi.reload()}>إعادة المحاولة</button>}
        />
      ) : exams.length === 0 ? (
        <EmptyState
          icon={<IconExam size={26} />}
          title="لا امتحانات مسجّلة"
          text="أضف مواعيد امتحاناتك، وسيظهر عدّاد تنازلي لأقربها في لوحة التحكم."
          action={<button type="button" className="btn btn-primary" onClick={startCreate}><IconPlus size={16} /> إضافة امتحان</button>}
        />
      ) : (
        <>
          {grouped.map((group) => (
            <section className="exam-group" key={group.label}>
              <h3 className="group-label">{group.label}</h3>
              <ul className="exam-list">
                {group.exams.map((exam) => (
                  <li className="exam-row card" key={exam.id}>
                    <div className="exam-date" style={{ ['--course-color' as string]: exam.courseColor ?? 'var(--primary)' }}>
                      <strong className="num">{new Date(exam.examAt).getDate()}</strong>
                      <span>{formatMonthShort(exam.examAt)}</span>
                    </div>
                    <div className="grow">
                      <div className="row gap-8 wrap">
                        <h3 className="exam-title">{exam.title}</h3>
                        {exam.courseName ? (
                          <span className="chip tiny-chip">
                            <span className="chip-dot" style={{ background: exam.courseColor ?? 'var(--muted)' }} />
                            {exam.courseName}
                          </span>
                        ) : null}
                      </div>
                      <p className="tiny muted" style={{ marginTop: 4 }}>
                        {formatDate(exam.examAt, { weekday: 'long' })} · {formatTime(exam.examAt)}
                        {exam.durationMinutes ? ` · ${exam.durationMinutes} دقيقة` : ''}
                        {exam.location ? ` · ${exam.location}` : ''}
                        {exam.weight ? ` · ${exam.weight}% من الدرجة` : ''}
                      </p>
                      {exam.notes ? <p className="small muted" style={{ marginTop: 6 }}>{exam.notes}</p> : null}
                    </div>
                    <div className="exam-side">
                      <Countdown target={exam.examAt} compact />
                      <div className="row gap-4">
                        <button type="button" className="icon-btn" onClick={() => startEdit(exam)} aria-label={`تعديل ${exam.title}`}>
                          <IconEdit size={17} />
                        </button>
                        <ConfirmDelete onConfirm={() => remove(exam)} label={`حذف ${exam.title}`} />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          {past.length > 0 ? (
            <section className="exam-group">
              <h3 className="group-label muted">امتحانات سابقة</h3>
              <ul className="exam-list">
                {past.map((exam) => (
                  <li className="exam-row card past" key={exam.id}>
                    <div className="exam-date">
                      <strong className="num">{new Date(exam.examAt).getDate()}</strong>
                      <span>{formatMonthShort(exam.examAt)}</span>
                    </div>
                    <div className="grow">
                      <h3 className="exam-title">{exam.title}</h3>
                      <p className="tiny muted">
                        {exam.courseName ?? 'بدون مقرر'} · {formatDate(exam.examAt)} · {relativeDays(exam.examAt)}
                      </p>
                    </div>
                    <ConfirmDelete onConfirm={() => remove(exam)} label={`حذف ${exam.title}`} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'تعديل الامتحان' : 'امتحان جديد'}
        description="الموعد يُستخدم لحساب العدّاد التنازلي في لوحة التحكم."
        footer={
          <div className="row gap-10" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn" onClick={() => setOpen(false)}>إلغاء</button>
            <button type="submit" form="exam-form" className="btn btn-primary" disabled={busy}>
              {busy ? 'جارٍ الحفظ…' : editing ? 'حفظ التعديلات' : 'إضافة الامتحان'}
            </button>
          </div>
        }
      >
        <form id="exam-form" className="form-grid" onSubmit={save} noValidate>
          <Field label="عنوان الامتحان" error={fields.title} htmlFor="exam-title">
            <input
              id="exam-title"
              className="input"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="امتحان منتصف الفصل"
              aria-invalid={Boolean(fields.title)}
              required
            />
          </Field>

          <div className="form-row">
            <Field label="المقرر" error={fields.courseId} htmlFor="exam-course">
              <select
                id="exam-course"
                className="select"
                value={form.courseId}
                onChange={(event) => setForm({ ...form, courseId: event.target.value })}
              >
                <option value="">بدون مقرر</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>{course.name}</option>
                ))}
              </select>
            </Field>
            <Field label="الموعد" error={fields.examAt} htmlFor="exam-date">
              <input
                id="exam-date"
                className="input"
                type="datetime-local"
                value={form.examAt}
                onChange={(event) => setForm({ ...form, examAt: event.target.value })}
                aria-invalid={Boolean(fields.examAt)}
                required
              />
            </Field>
          </div>

          <div className="form-row">
            <Field label="المدة (دقيقة)" error={fields.durationMinutes} htmlFor="exam-duration">
              <input
                id="exam-duration"
                className="input num"
                type="number"
                min={5}
                max={480}
                value={form.durationMinutes}
                onChange={(event) => setForm({ ...form, durationMinutes: event.target.value })}
                placeholder="90"
              />
            </Field>
            <Field label="الوزن من الدرجة (%)" error={fields.weight} htmlFor="exam-weight">
              <input
                id="exam-weight"
                className="input num"
                type="number"
                min={0}
                max={100}
                value={form.weight}
                onChange={(event) => setForm({ ...form, weight: event.target.value })}
                placeholder="30"
              />
            </Field>
          </div>

          <Field label="المكان" error={fields.location} htmlFor="exam-location">
            <input
              id="exam-location"
              className="input"
              value={form.location}
              onChange={(event) => setForm({ ...form, location: event.target.value })}
              placeholder="قاعة 204 — مبنى الحاسبات"
            />
          </Field>

          <Field label="ملاحظات" error={fields.notes} htmlFor="exam-notes">
            <textarea
              id="exam-notes"
              className="textarea"
              value={form.notes}
              onChange={(event) => setForm({ ...form, notes: event.target.value })}
              placeholder="الفصول 1–5، مع التركيز على الأشجار المتوازنة."
            />
          </Field>

          {formError ? <div className="form-alert" role="alert">{formError}</div> : null}
        </form>
      </Modal>
    </div>
  );
}
