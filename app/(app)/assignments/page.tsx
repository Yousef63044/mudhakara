'use client';

import { useMemo, useState } from 'react';
import { ApiError, apiDelete, apiPatch, apiPost } from '@/lib/api';
import { formatDateShort, formatTime, fromLocalInputValue, isOverdue, relativeDays, toLocalInputValue } from '@/lib/format';
import { useApi } from '@/lib/use-api';
import type { Assignment, Course } from '@/lib/types';
import { Modal } from '@/components/modal';
import { useToast } from '@/components/toast';
import { ConfirmDelete, EmptyState, Field, Skeleton } from '@/components/ui';
import { IconArrowLeft, IconClipboard, IconEdit, IconPlus } from '@/components/icons';

const COLUMNS = [
  { key: 'todo' as const, title: 'في الانتظار', hint: 'لم يبدأ بعد' },
  { key: 'doing' as const, title: 'قيد التنفيذ', hint: 'جارٍ العمل عليه' },
  { key: 'done' as const, title: 'منجز', hint: 'انتهى' },
];

const PRIORITY_LABEL: Record<Assignment['priority'], string> = { high: 'عالية', normal: 'عادية', low: 'منخفضة' };

type FormState = {
  title: string; details: string; courseId: string; dueAt: string;
  status: Assignment['status']; priority: Assignment['priority'];
};

function emptyForm(courseId = ''): FormState {
  const date = new Date();
  date.setDate(date.getDate() + 3);
  date.setHours(23, 59, 0, 0);
  return { title: '', details: '', courseId, dueAt: toLocalInputValue(date), status: 'todo', priority: 'normal' };
}

export default function AssignmentsPage() {
  const assignmentsApi = useApi<{ assignments: Assignment[] }>('/api/assignments');
  const coursesApi = useApi<{ courses: Course[] }>('/api/courses');
  const toast = useToast();
  const [filter, setFilter] = useState<'all' | 'open' | 'done'>('all');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Assignment | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [fields, setFields] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);

  const assignments = assignmentsApi.data?.assignments ?? [];
  const courses = coursesApi.data?.courses ?? [];

  const visible = useMemo(() => {
    if (filter === 'open') return assignments.filter((item) => item.status !== 'done');
    if (filter === 'done') return assignments.filter((item) => item.status === 'done');
    return assignments;
  }, [assignments, filter]);

  const counts = useMemo(() => ({
    all: assignments.length,
    open: assignments.filter((item) => item.status !== 'done').length,
    done: assignments.filter((item) => item.status === 'done').length,
    overdue: assignments.filter((item) => item.status !== 'done' && isOverdue(item.dueAt)).length,
  }), [assignments]);

  function startCreate(status: Assignment['status'] = 'todo') {
    setEditing(null);
    setForm({ ...emptyForm(courses[0]?.id ?? ''), status });
    setFields({});
    setFormError(null);
    setOpen(true);
  }

  function startEdit(item: Assignment) {
    setEditing(item);
    setForm({
      title: item.title,
      details: item.details ?? '',
      courseId: item.courseId ?? '',
      dueAt: item.dueAt ? toLocalInputValue(item.dueAt) : '',
      status: item.status,
      priority: item.priority,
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
      title: form.title,
      details: form.details,
      courseId: form.courseId || null,
      dueAt: form.dueAt ? fromLocalInputValue(form.dueAt) : null,
      status: form.status,
      priority: form.priority,
    };
    try {
      if (editing) {
        await apiPatch(`/api/assignments/${editing.id}`, payload);
        toast.push('تم تحديث الواجب.');
      } else {
        await apiPost('/api/assignments', payload);
        toast.push('أُضيف الواجب.');
      }
      setOpen(false);
      await Promise.all([assignmentsApi.reload(), coursesApi.reload()]);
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

  async function move(item: Assignment, status: Assignment['status']) {
    if (item.status === status) return;
    try {
      await apiPatch(`/api/assignments/${item.id}`, { status });
      await assignmentsApi.reload();
    } catch {
      toast.push('تعذّر تحديث الحالة.', 'error');
    }
  }

  async function remove(item: Assignment) {
    try {
      await apiDelete(`/api/assignments/${item.id}`);
      toast.push('حُذف الواجب.');
      await assignmentsApi.reload();
    } catch {
      toast.push('تعذّر الحذف.', 'error');
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h2>الواجبات</h2>
          <p className="muted small">
            {counts.open} مفتوحة
            {counts.overdue > 0 ? ` · ${counts.overdue} متأخرة` : ''}
            {counts.done > 0 ? ` · ${counts.done} منجزة` : ''}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => startCreate()}>
          <IconPlus size={17} />
          إضافة واجب
        </button>
      </header>

      <div className="filter-row" role="tablist" aria-label="تصفية الواجبات">
        {([
          ['all', `الكل (${counts.all})`],
          ['open', `مفتوحة (${counts.open})`],
          ['done', `منجزة (${counts.done})`],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={filter === key}
            className={`filter-chip${filter === key ? ' active' : ''}`}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {assignmentsApi.loading && !assignmentsApi.data ? (
        <div className="board">
          {COLUMNS.map((column) => (
            <div className="board-col" key={column.key}>
              <div className="board-head"><Skeleton height={14} width={90} /></div>
              <Skeleton height={96} />
              <Skeleton height={96} />
            </div>
          ))}
        </div>
      ) : assignmentsApi.error ? (
        <EmptyState
          icon={<IconClipboard size={26} />}
          title="تعذّر تحميل الواجبات"
          text={assignmentsApi.error}
          action={<button type="button" className="btn btn-primary" onClick={() => assignmentsApi.reload()}>إعادة المحاولة</button>}
        />
      ) : assignments.length === 0 ? (
        <EmptyState
          icon={<IconClipboard size={26} />}
          title="لا واجبات بعد"
          text="أضف أول واجب وحدّد موعده، وسيظهر تلقائيًا في «ما هو مستحق» على لوحة التحكم."
          action={<button type="button" className="btn btn-primary" onClick={() => startCreate()}><IconPlus size={16} /> إضافة واجب</button>}
        />
      ) : (
        <div className="board">
          {COLUMNS.map((column) => {
            const items = visible.filter((item) => item.status === column.key);
            return (
              <div
                className={`board-col${dragOver === column.key ? ' drag-over' : ''}`}
                key={column.key}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragOver(column.key);
                }}
                onDragLeave={() => setDragOver((current) => (current === column.key ? null : current))}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragOver(null);
                  const id = event.dataTransfer.getData('text/plain') || dragId;
                  const item = assignments.find((entry) => entry.id === id);
                  if (item) void move(item, column.key);
                  setDragId(null);
                }}
              >
                <div className="board-head">
                  <span className={`board-dot dot-${column.key}`} />
                  <h3>{column.title}</h3>
                  <span className="board-count num">{items.length}</span>
                  <button type="button" className="icon-btn" onClick={() => startCreate(column.key)} aria-label={`إضافة واجب في ${column.title}`}>
                    <IconPlus size={16} />
                  </button>
                </div>
                <p className="tiny muted board-hint">{column.hint}</p>

                <div className="board-items">
                  {items.length === 0 ? (
                    <p className="board-empty tiny">لا شيء هنا</p>
                  ) : (
                    items.map((item) => {
                      const overdue = item.status !== 'done' && isOverdue(item.dueAt);
                      return (
                        <article
                          className={`task-card${dragId === item.id ? ' dragging' : ''}`}
                          key={item.id}
                          draggable
                          onDragStart={(event) => {
                            setDragId(item.id);
                            event.dataTransfer.setData('text/plain', item.id);
                            event.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragEnd={() => setDragId(null)}
                        >
                          <div className="task-top">
                            <span className={`priority-dot p-${item.priority}`} title={`أولوية ${PRIORITY_LABEL[item.priority]}`} />
                            <p className="task-title">{item.title}</p>
                          </div>

                          {item.details ? <p className="task-details tiny muted">{item.details}</p> : null}

                          <div className="row gap-6 wrap" style={{ marginTop: 8 }}>
                            {item.courseName ? (
                              <span className="chip tiny-chip">
                                <span className="chip-dot" style={{ background: item.courseColor ?? 'var(--muted)' }} />
                                {item.courseName}
                              </span>
                            ) : null}
                            {item.dueAt ? (
                              <span className={`chip tiny-chip ${overdue ? 'chip-danger' : ''}`}>
                                {formatDateShort(item.dueAt)} · {formatTime(item.dueAt)}
                              </span>
                            ) : null}
                          </div>

                          <div className="task-foot">
                            <span className={`badge ${overdue ? 'badge-danger' : item.status === 'done' ? 'badge-ok' : 'badge-neutral'}`}>
                              {item.status === 'done' ? 'منجز' : item.dueAt ? relativeDays(item.dueAt) : 'بدون موعد'}
                            </span>
                            <div className="row gap-4">
                              {item.status !== 'done' ? (
                                <button
                                  type="button"
                                  className="icon-btn"
                                  onClick={() => move(item, item.status === 'todo' ? 'doing' : 'done')}
                                  aria-label={item.status === 'todo' ? 'ابدأ التنفيذ' : 'تعليم كمنجز'}
                                  title={item.status === 'todo' ? 'ابدأ التنفيذ' : 'تعليم كمنجز'}
                                >
                                  <IconArrowLeft size={16} />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="icon-btn"
                                  onClick={() => move(item, 'todo')}
                                  aria-label="إعادة إلى الانتظار"
                                  title="إعادة إلى الانتظار"
                                >
                                  <IconArrowLeft size={16} style={{ transform: 'rotate(180deg)' }} />
                                </button>
                              )}
                              <button type="button" className="icon-btn" onClick={() => startEdit(item)} aria-label={`تعديل ${item.title}`}>
                                <IconEdit size={16} />
                              </button>
                              <ConfirmDelete onConfirm={() => remove(item)} label={`حذف ${item.title}`} />
                            </div>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'تعديل الواجب' : 'واجب جديد'}
        description="اسحب البطاقة بين الأعمدة، أو غيّر الحالة من هنا."
        footer={
          <div className="row gap-10" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn" onClick={() => setOpen(false)}>إلغاء</button>
            <button type="submit" form="assignment-form" className="btn btn-primary" disabled={busy}>
              {busy ? 'جارٍ الحفظ…' : editing ? 'حفظ التعديلات' : 'إضافة الواجب'}
            </button>
          </div>
        }
      >
        <form id="assignment-form" className="form-grid" onSubmit={save} noValidate>
          <Field label="عنوان الواجب" error={fields.title} htmlFor="task-title">
            <input
              id="task-title"
              className="input"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="واجب 5 — تطبيع قواعد البيانات"
              aria-invalid={Boolean(fields.title)}
              required
            />
          </Field>

          <div className="form-row">
            <Field label="المقرر" error={fields.courseId} htmlFor="task-course">
              <select
                id="task-course"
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
            <Field label="موعد التسليم" error={fields.dueAt} htmlFor="task-due">
              <input
                id="task-due"
                className="input"
                type="datetime-local"
                value={form.dueAt}
                onChange={(event) => setForm({ ...form, dueAt: event.target.value })}
              />
            </Field>
          </div>

          <div className="form-row">
            <Field label="الحالة" error={fields.status} htmlFor="task-status">
              <select
                id="task-status"
                className="select"
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value as Assignment['status'] })}
              >
                <option value="todo">في الانتظار</option>
                <option value="doing">قيد التنفيذ</option>
                <option value="done">منجز</option>
              </select>
            </Field>
            <Field label="الأولوية" error={fields.priority} htmlFor="task-priority">
              <select
                id="task-priority"
                className="select"
                value={form.priority}
                onChange={(event) => setForm({ ...form, priority: event.target.value as Assignment['priority'] })}
              >
                <option value="high">عالية</option>
                <option value="normal">عادية</option>
                <option value="low">منخفضة</option>
              </select>
            </Field>
          </div>

          <Field label="تفاصيل" error={fields.details} htmlFor="task-details">
            <textarea
              id="task-details"
              className="textarea"
              value={form.details}
              onChange={(event) => setForm({ ...form, details: event.target.value })}
              placeholder="ما المطلوب بالتحديد؟"
            />
          </Field>

          {formError ? <div className="form-alert" role="alert">{formError}</div> : null}
        </form>
      </Modal>
    </div>
  );
}
