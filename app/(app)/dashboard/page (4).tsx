'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { apiPatch } from '@/lib/api';
import { formatDateShort, formatTime, hoursLabel, isOverdue, isToday, minutesLabel, relativeDays } from '@/lib/format';
import { useApi } from '@/lib/use-api';
import type { DashboardData } from '@/lib/types';
import { Countdown } from '@/components/countdown';
import { useToast } from '@/components/toast';
import { EmptyState, ProgressRing, Skeleton, StatCard } from '@/components/ui';
import {
  IconArrowLeft, IconBook, IconClipboard, IconClock, IconExam, IconFlame, IconPlus, IconSpark, IconTarget,
} from '@/components/icons';

export default function DashboardPage() {
  const { data, loading, error, reload } = useApi<DashboardData>('/api/dashboard');
  const toast = useToast();

  const maxCourseMinutes = useMemo(
    () => Math.max(1, ...(data?.hoursByCourse.map((course) => course.minutes) ?? [1])),
    [data],
  );
  const maxDayMinutes = useMemo(
    () => Math.max(60, ...(data?.activity.map((day) => day.minutes) ?? [60])),
    [data],
  );

  async function completeAssignment(id: string) {
    try {
      await apiPatch(`/api/assignments/${id}`, { status: 'done' });
      toast.push('أُنجز الواجب، أحسنت.');
      await reload();
    } catch {
      toast.push('تعذّر تحديث الواجب.', 'error');
    }
  }

  if (loading && !data) return <DashboardSkeleton />;

  if (error) {
    return (
      <EmptyState
        icon={<IconSpark size={26} />}
        title="تعذّر تحميل لوحة التحكم"
        text={error}
        action={<button type="button" className="btn btn-primary" onClick={() => reload()}>إعادة المحاولة</button>}
      />
    );
  }

  if (!data) return null;

  const { stats, nextExam, dueSoon, hoursByCourse, activity, upcomingExams } = data;
  const weekTotal = data.week.reduce((sum, day) => sum + day.minutes, 0);

  if (stats.activeCourses === 0) {
    return (
      <div className="dash">
        <div className="onboarding card card-pad animate-in">
          <span className="chip chip-line"><IconSpark size={15} /> لنبدأ</span>
          <h2>لوحة التحكم تنتظر أول مقرر</h2>
          <p className="muted">
            أضف مقررات فصلك أولًا، ثم مواعيد الامتحانات والواجبات. بعدها ستجد هنا عدّادًا لأقرب امتحان
            وتوزيع ساعاتك على المقررات.
          </p>
          <ol className="onboarding-steps">
            <li><span>1</span> أضف مقررًا واحدًا على الأقل من صفحة المقررات.</li>
            <li><span>2</span> سجّل مواعيد الامتحانات القادمة.</li>
            <li><span>3</span> سجّل أول جلسة مذاكرة اليوم.</li>
          </ol>
          <div className="row gap-10 wrap">
            <Link href="/courses" className="btn btn-primary">إضافة مقرر</Link>
            <Link href="/sessions" className="btn">تسجيل جلسة</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dash">
      <section className="dash-hero">
        <div className="exam-hero card">
          {nextExam ? (
            <>
              <div className="exam-hero-head">
                <span className="chip chip-on-dark"><IconExam size={14} /> أقرب امتحان</span>
                {nextExam.courseName ? (
                  <span className="exam-hero-course">
                    <span className="chip-dot" style={{ background: nextExam.courseColor ?? '#fff' }} />
                    {nextExam.courseName}
                  </span>
                ) : null}
              </div>
              <h2 className="exam-hero-title">{nextExam.title}</h2>
              <Countdown target={nextExam.examAt} />
              <div className="exam-hero-foot">
                {nextExam.location ? <span className="truncate">{nextExam.location}</span> : null}
                {nextExam.weight ? <span className="dot-sep">·</span> : null}
                {nextExam.weight ? <span>{nextExam.weight}% من الدرجة</span> : null}
                <Link href="/exams" className="exam-hero-link">
                  كل الامتحانات
                  <IconArrowLeft size={15} />
                </Link>
              </div>
            </>
          ) : (
            <div className="exam-hero-empty">
              <IconExam size={26} />
              <h2>لا امتحانات قادمة</h2>
              <p className="small">أضف مواعيد امتحاناتك ليظهر العدّاد التنازلي هنا.</p>
              <Link href="/exams" className="btn btn-sm" style={{ marginTop: 10 }}>
                <IconPlus size={15} /> إضافة امتحان
              </Link>
            </div>
          )}
        </div>

        <div className="today-card card card-pad">
          <div className="between">
            <div>
              <p className="eyebrow">آخر ٧ أيام</p>
              <p className="today-total num">{minutesLabel(weekTotal)}</p>
              <p className="tiny muted">{stats.sessionsLast7Days} جلسة مذاكرة</p>
            </div>
            <ProgressRing
              value={weekTotal}
              max={Math.max(weekTotal, 600)}
              label={`${hoursLabel(weekTotal)}س`}
              color="var(--primary)"
              size={74}
            />
          </div>

          <div className="spark" aria-hidden>
            {data.week.map((day) => (
              <span
                key={day.date}
                className="spark-bar"
                style={{ height: `${Math.max(6, Math.round((day.minutes / maxDayMinutes) * 100))}%` }}
                title={`${formatDateShort(day.date)} — ${minutesLabel(day.minutes)}`}
              />
            ))}
          </div>

          <div className="streak-row">
            <span className="streak-flame"><IconFlame size={18} /></span>
            <span className="small">
              <strong className="num">{stats.streakDays}</strong> {stats.streakDays === 1 ? 'يوم متواصل' : 'أيام متواصلة'}
            </span>
            <Link href="/sessions" className="btn btn-sm btn-ghost" style={{ marginInlineStart: 'auto' }}>
              سجّل اليوم
            </Link>
          </div>
        </div>
      </section>

      <section className="stat-grid">
        <StatCard
          icon={<IconClock size={18} />}
          label="ساعات آخر ٧ أيام"
          value={`${hoursLabel(weekTotal)} س`}
          hint={`${stats.sessionsLast7Days} جلسة`}
        />
        <StatCard
          icon={<IconClipboard size={18} />}
          label="واجبات مفتوحة"
          value={stats.openAssignments}
          hint={stats.overdueAssignments > 0 ? `${stats.overdueAssignments} متأخر` : 'لا متأخرات'}
          tone={stats.overdueAssignments > 0 ? 'warn' : 'default'}
        />
        <StatCard
          icon={<IconBook size={18} />}
          label="مقررات نشطة"
          value={stats.activeCourses}
          hint="هذا الفصل"
        />
        <StatCard
          icon={<IconTarget size={18} />}
          label="إجمالي الساعات"
          value={`${hoursLabel(stats.totalMinutes)} س`}
          hint="منذ البداية"
          tone="primary"
        />
      </section>

      <section className="dash-columns">
        <div className="card card-pad">
          <div className="section-title">
            <h2>ما هو مستحق</h2>
            <Link href="/assignments" className="small muted">عرض الكل</Link>
          </div>

          {dueSoon.length === 0 ? (
            <p className="muted small" style={{ padding: '12px 0' }}>لا واجبات مفتوحة. استمتع بيومك.</p>
          ) : (
            <ul className="due-list">
              {dueSoon.map((item) => {
                const overdue = isOverdue(item.dueAt);
                const today = item.dueAt ? isToday(item.dueAt) : false;
                return (
                  <li className="due-item" key={item.id}>
                    <button
                      type="button"
                      className="due-check"
                      onClick={() => completeAssignment(item.id)}
                      aria-label={`إنجاز ${item.title}`}
                      title="تعليم كمنجز"
                    />
                    <div className="grow">
                      <p className="due-title truncate">{item.title}</p>
                      <div className="row gap-8 wrap" style={{ marginTop: 3 }}>
                        {item.courseName ? (
                          <span className="chip tiny-chip">
                            <span className="chip-dot" style={{ background: item.courseColor ?? 'var(--muted)' }} />
                            {item.courseName}
                          </span>
                        ) : null}
                        <span className="tiny muted">
                          {item.dueAt ? `${formatDateShort(item.dueAt)} · ${formatTime(item.dueAt)}` : 'بدون موعد'}
                        </span>
                      </div>
                    </div>
                    <span className={`badge ${overdue ? 'badge-danger' : today ? 'badge-warn' : 'badge-neutral'}`}>
                      {item.dueAt ? relativeDays(item.dueAt) : '—'}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="card card-pad">
          <div className="section-title">
            <h2>الساعات لكل مقرر</h2>
            <Link href="/courses" className="small muted">المقررات</Link>
          </div>

          {hoursByCourse.length === 0 ? (
            <p className="muted small">لم تُسجّل ساعات بعد.</p>
          ) : (
            <ul className="bar-list">
              {hoursByCourse.map((course) => (
                <li key={course.id ?? 'none'}>
                  <div className="between" style={{ marginBottom: 6 }}>
                    <span className="small truncate">{course.name}</span>
                    <span className="small muted num">{hoursLabel(course.minutes)} س</span>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${Math.max(3, (course.minutes / maxCourseMinutes) * 100)}%`,
                        background: course.color,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="dash-columns">
        <div className="card card-pad">
          <div className="section-title">
            <h2>نشاط آخر ١٤ يومًا</h2>
            <span className="eyebrow">دقائق المذاكرة</span>
          </div>
          <div className="activity-chart">
            {activity.map((day) => (
              <div className="activity-col" key={day.date}>
                <span className="activity-value num">{day.minutes > 0 ? day.minutes : ''}</span>
                <div className="activity-track">
                  <div
                    className="activity-bar"
                    style={{ height: `${Math.max(day.minutes > 0 ? 6 : 2, (day.minutes / maxDayMinutes) * 100)}%` }}
                  />
                </div>
                <span className="activity-label num">{new Date(day.date).getDate()}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card card-pad">
          <div className="section-title">
            <h2>امتحانات قادمة</h2>
            <Link href="/exams" className="small muted">الكل</Link>
          </div>
          {upcomingExams.length === 0 ? (
            <p className="muted small">لا امتحانات مسجّلة.</p>
          ) : (
            <ul className="mini-exam-list">
              {upcomingExams.map((exam) => (
                <li key={exam.id}>
                  <span className="mini-exam-date">
                    <strong className="num">{new Date(exam.examAt).getDate()}</strong>
                    <small>{formatDateShort(exam.examAt).split(' ').slice(-1)}</small>
                  </span>
                  <div className="grow">
                    <p className="small strong truncate">{exam.title}</p>
                    <p className="tiny muted truncate">
                      {exam.courseName ?? 'بدون مقرر'} · {formatTime(exam.examAt)}
                    </p>
                  </div>
                  <span className="badge badge-ok">{relativeDays(exam.examAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="dash">
      <section className="dash-hero">
        <div className="card card-pad" style={{ minHeight: 240 }}>
          <Skeleton height={14} width={120} />
          <div style={{ height: 18 }} />
          <Skeleton height={30} width="60%" />
          <div style={{ height: 22 }} />
          <Skeleton height={76} />
        </div>
        <div className="card card-pad" style={{ minHeight: 240 }}>
          <Skeleton height={14} width={90} />
          <div style={{ height: 18 }} />
          <Skeleton height={44} width="50%" />
          <div style={{ height: 20 }} />
          <Skeleton height={54} />
        </div>
      </section>
      <section className="stat-grid">
        {[0, 1, 2, 3].map((key) => (
          <div className="card card-pad" key={key} style={{ minHeight: 112 }}>
            <Skeleton height={12} width={80} />
            <div style={{ height: 14 }} />
            <Skeleton height={26} width="55%" />
          </div>
        ))}
      </section>
    </div>
  );
}
