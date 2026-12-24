'use client';

import { useEffect, useMemo, useState } from 'react';
import { ApiError, apiDelete, apiPost } from '@/lib/api';
import { formatTime, formatWeekday, hoursLabel, minutesLabel } from '@/lib/format';
import { useApi } from '@/lib/use-api';
import type { Course, DashboardData, StudySession } from '@/lib/types';
import { useToast } from '@/components/toast';
import { ConfirmDelete, EmptyState, Field, ProgressRing, Skeleton } from '@/components/ui';
import { IconClock, IconPlus } from '@/components/icons';

const PRESETS = [25, 45, 60, 90];

function nowParts() {
  const now = new Date();
  const pad = (num: number) => String(num).padStart(2, '0');
  return {
    date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    time: `${pad(now.getHours())}:${pad(Math.floor(now.getMinutes() / 5) * 5)}`,
  };
}

function dayKeyLocal(value: string) {
  const date = new Date(value);
  const pad = (num: number) => String(num).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export default function SessionsPage() {
  const sessionsApi = useApi<{ sessions: StudySession[] }>('/api/study-sessions?limit=120');
  const coursesApi = useApi<{ courses: Course[] }>('/api/courses');
  const dashboardApi = useApi<DashboardData>('/api/dashboard');
  const toast = useToast();

  const initial = nowParts();
  const [courseId, setCourseId] = useState('');
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time);
  const [minutes, setMinutes] = useState('45');
  const [focus, setFocus] = useState(3);
  const [notes, setNotes] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const courses = coursesApi.data?.courses ?? [];
  const sessions = sessionsApi.data?.sessions ?? [];

  useEffect(() => {
    if (!courseId && courses.length > 0) setCourseId(courses[0].id);
  }, [courses, courseId]);

  const grouped = useMemo(() => {
    const groups: { key: string; label: string; minutes: number; items: StudySession[] }[] = [];
    for (const session of sessions) {
      const key = dayKeyLocal(session.studiedAt);
      const last = groups[groups.length - 1];
      if (last && last.key === key) {
        last.items.push(session);
        last.minutes += session.minutes;
      } else {
        groups.push({ key, label: formatWeekday(session.studiedAt), minutes: session.minutes, items: [session] });
      }
    }
    return groups;
  }, [sessions]);

  const todayTotal = useMemo(() => {
    const today = dayKeyLocal(new Date().toISOString());
    return sessions.filter((session) => dayKeyLocal(session.studiedAt) === today)
      .reduce((sum, session) => sum + session.minutes, 0);
  }, [sessions]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setFields({});
    setFormError(null);

    const studiedAt = new Date(`${date}T${time}`);
    if (Number.isNaN(studiedAt.getTime())) {
      setFields({ studiedAt: 'التاريخ أو الوقت غير صحيح.' });
      setBusy(false);
      return;
    }

    try {
      await apiPost('/api/study-sessions', {
        courseId: courseId || null,
        studiedAt: studiedAt.toISOString(),
        minutes: Number(minutes),
        focus,
        notes,
      });
      toast.push(`سُجّلت ${minutesLabel(Number(minutes))} من المذاكرة.`);
      setNotes('');
      await Promise.all([sessionsApi.reload(), dashboardApi.reload(), coursesApi.reload()]);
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

  async function remove(session: StudySession) {
    try {
      await apiDelete(`/api/study-sessions/${session.id}`);
      toast.push('حُذفت الجلسة.');
      await Promise.all([sessionsApi.reload(), dashboardApi.reload()]);
    } catch {
      toast.push('تعذّر الحذف.', 'error');
    }
  }

  const stats = dashboardApi.data?.stats;
  const byCourse = dashboardApi.data?.hoursByCourse ?? [];
  const maxCourse = Math.max(1, ...byCourse.map((course) => course.minutes));

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h2>جلسات المذاكرة</h2>
          <p className="muted small">
            اليوم: <span className="num">{minutesLabel(todayTotal)}</span>
            {stats ? ` · آخر ٧ أيام: ${hoursLabel(stats.minutesLast7Days)} ساعة` : ''}
          </p>
        </div>
      </header>

      <div className="sessions-grid">
        <form className="card card-pad session-form" id="new" onSubmit={submit} noValidate>
          <div className="section-title" style={{ marginBottom: 18 }}>
            <h2>جلسة جديدة</h2>
            <IconClock size={18} />
          </div>

          <div className="form-grid">
            <Field label="المقرر" error={fields.courseId} htmlFor="session-course">
              <select id="session-course" className="select" value={courseId} onChange={(event) => setCourseId(event.target.value)}>
                <option value="">بدون مقرر</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>{course.name}</option>
                ))}
              </select>
            </Field>

            <div className="form-row">
              <Field label="التاريخ" error={fields.studiedAt} htmlFor="session-date">
                <input
                  id="session-date"
                  className="input num"
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  required
                />
              </Field>
              <Field label="الوقت" htmlFor="session-time">
                <input
                  id="session-time"
                  className="input num"
                  type="time"
                  value={time}
                  onChange={(event) => setTime(event.target.value)}
                  required
                />
              </Field>
            </div>

            <Field label="المدة (دقيقة)" error={fields.minutes} htmlFor="session-minutes">
              <div className="preset-row">
                {PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`preset${Number(minutes) === preset ? ' active' : ''}`}
                    onClick={() => setMinutes(String(preset))}
                  >
                    {preset}
                  </button>
                ))}
                <input
                  id="session-minutes"
                  className="input num preset-custom"
                  type="number"
                  min={5}
                  max={600}
                  value={minutes}
                  onChange={(event) => setMinutes(event.target.value)}
                  aria-invalid={Boolean(fields.minutes)}
                  required
                />
              </div>
            </Field>

            <Field label="مستوى التركيز" hint="١ = مشتّت، ٥ = تركيز كامل">
              <div className="focus-row" role="radiogroup" aria-label="مستوى التركيز">
                {[1, 2, 3, 4, 5].map((level) => (
                  <button
                    key={level}
                    type="button"
                    role="radio"
                    aria-checked={focus === level}
                    aria-label={`تركيز ${level}`}
                    className={`focus-dot${focus >= level ? ' on' : ''}`}
                    onClick={() => setFocus(level)}
                  />
                ))}
                <span className="small muted num" style={{ marginInlineStart: 8 }}>{focus}/5</span>
              </div>
            </Field>

            <Field label="ملاحظات" error={fields.notes} htmlFor="session-notes">
              <textarea
                id="session-notes"
                className="textarea"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="ماذا أنجزت في هذه الجلسة؟"
              />
            </Field>

            {formError ? <div className="form-alert" role="alert">{formError}</div> : null}

            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              <IconPlus size={16} />
              {busy ? 'جارٍ التسجيل…' : 'تسجيل الجلسة'}
            </button>
          </div>
        </form>

        <div className="sessions-list">
          {dashboardApi.data ? (
            <div className="card card-pad summary-card">
              <div className="between">
                <div>
                  <p className="eyebrow">إجمالي المذاكرة</p>
                  <p className="today-total num">{hoursLabel(dashboardApi.data.stats.totalMinutes)} ساعة</p>
                  <p className="tiny muted">{dashboardApi.data.stats.streakDays} يوم متواصل</p>
                </div>
                <div className="ring-block">
                  <ProgressRing
                    value={dashboardApi.data.stats.minutesLast7Days}
                    max={Math.max(600, dashboardApi.data.stats.minutesLast7Days)}
                    label={`${hoursLabel(dashboardApi.data.stats.minutesLast7Days)}س`}
                    size={70}
                  />
                  <span className="ring-caption">آخر ٧ أيام</span>
                </div>
              </div>
              <ul className="bar-list" style={{ marginTop: 18 }}>
                {byCourse.map((course) => (
                  <li key={course.id ?? 'none'}>
                    <div className="between" style={{ marginBottom: 6 }}>
                      <span className="small truncate">{course.name}</span>
                      <span className="tiny muted num">{hoursLabel(course.minutes)} س</span>
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${Math.max(3, (course.minutes / maxCourse) * 100)}%`, background: course.color }} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {sessionsApi.loading && !sessionsApi.data ? (
            <div className="stack gap-10">
              {[0, 1, 2, 3].map((key) => <Skeleton key={key} height={64} radius={14} />)}
            </div>
          ) : sessionsApi.error ? (
            <EmptyState
              icon={<IconClock size={26} />}
              title="تعذّر تحميل الجلسات"
              text={sessionsApi.error}
              action={<button type="button" className="btn btn-primary" onClick={() => sessionsApi.reload()}>إعادة المحاولة</button>}
            />
          ) : sessions.length === 0 ? (
            <EmptyState
              icon={<IconClock size={26} />}
              title="لم تسجّل أي جلسة بعد"
              text="سجّل أول جلسة من النموذج المجاور، وستظهر هنا مع مجموع كل يوم."
            />
          ) : (
            grouped.map((group) => (
              <section className="session-day" key={group.key}>
                <div className="between day-head">
                  <h3>{group.label}</h3>
                  <span className="small muted num">{minutesLabel(group.minutes)}</span>
                </div>
                <ul className="session-items">
                  {group.items.map((session) => (
                    <li className="session-row card" key={session.id}>
                      <span className="session-time num">{formatTime(session.studiedAt)}</span>
                      <div className="grow">
                        <p className="small strong truncate">
                          {session.courseName ?? 'بدون مقرر'}
                        </p>
                        {session.notes ? <p className="tiny muted truncate">{session.notes}</p> : null}
                      </div>
                      <span className="chip tiny-chip num">{minutesLabel(session.minutes)}</span>
                      <span className="focus-mini" aria-label={`تركيز ${session.focus} من 5`}>
                        {Array.from({ length: 5 }).map((_, index) => (
                          <span key={index} className={`focus-mini-dot${index < session.focus ? ' on' : ''}`} />
                        ))}
                      </span>
                      <ConfirmDelete onConfirm={() => remove(session)} label="حذف الجلسة" />
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
