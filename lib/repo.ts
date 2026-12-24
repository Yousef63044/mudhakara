import { getDb, query, queryOne } from './db';
import type { AssignmentInput, CourseInput, ExamInput, StudySessionInput } from './validation';

export type Course = {
  id: string; name: string; code: string | null; instructor: string | null; color: string;
  credits: number | null; semester: string | null; targetHours: number; loggedMinutes: number;
  sessionCount: number; nextExamAt: string | null; openAssignments: number; createdAt: string;
};

export type Exam = {
  id: string; title: string; examAt: string; durationMinutes: number | null; location: string | null;
  weight: number | null; notes: string | null; courseId: string | null;
  courseName: string | null; courseColor: string | null; createdAt: string;
};

export type Assignment = {
  id: string; title: string; details: string | null; dueAt: string | null;
  status: 'todo' | 'doing' | 'done'; priority: 'low' | 'normal' | 'high';
  completedAt: string | null; courseId: string | null;
  courseName: string | null; courseColor: string | null; createdAt: string;
};

export type StudySession = {
  id: string; studiedAt: string; minutes: number; focus: number; notes: string | null;
  courseId: string | null; courseName: string | null; courseColor: string | null;
};

export type PublicUser = { id: string; name: string; email: string; createdAt: string };

// --- users -----------------------------------------------------------------

export async function findUserByEmail(email: string) {
  return queryOne<{ id: string; name: string; email: string; password_hash: string }>(
    'select id, name, email, password_hash from users where lower(email) = lower($1)',
    [email],
  );
}

export async function createUser(name: string, email: string, passwordHash: string) {
  return queryOne<{ id: string; name: string; email: string; created_at: string }>(
    'insert into users (name, email, password_hash) values ($1, $2, $3) returning id, name, email, created_at',
    [name, email, passwordHash],
  );
}

export function toPublicUser(user: { id: string; name: string; email: string; created_at: string }): PublicUser {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.created_at };
}

// --- courses ---------------------------------------------------------------

const COURSE_SELECT = `
  select c.id, c.name, c.code, c.instructor, c.color,
         c.credits::int as credits, c.semester,
         c.target_hours::float8 as "targetHours",
         coalesce(s.minutes, 0)::int as "loggedMinutes",
         coalesce(s.session_count, 0)::int as "sessionCount",
         (select min(e.exam_at) from exams e where e.course_id = c.id and e.exam_at > now()) as "nextExamAt",
         (select count(*)::int from assignments a where a.course_id = c.id and a.status <> 'done') as "openAssignments",
         c.created_at as "createdAt"
    from courses c
    left join (
      select course_id, sum(minutes) as minutes, count(*) as session_count
        from study_sessions where user_id = $1 group by course_id
    ) s on s.course_id = c.id
   where c.user_id = $1 and c.archived = false`;

export async function listCourses(userId: string) {
  return query<Course>(`${COURSE_SELECT} order by c.created_at asc`, [userId]);
}

export async function getCourse(userId: string, id: string) {
  return queryOne<Course>(`${COURSE_SELECT} and c.id = $2`, [userId, id]);
}

export async function createCourse(userId: string, input: CourseInput) {
  return queryOne<{ id: string }>(
    `insert into courses (user_id, name, code, instructor, color, credits, semester, target_hours)
     values ($1, $2, $3, $4, $5, $6, $7, $8) returning id`,
    [userId, input.name, input.code, input.instructor, input.color, input.credits, input.semester, input.targetHours],
  );
}

export async function updateCourse(userId: string, id: string, input: CourseInput) {
  const db = await getDb();
  const result = await db.query(
    `update courses
        set name = $3, code = $4, instructor = $5, color = $6, credits = $7, semester = $8, target_hours = $9
      where id = $2 and user_id = $1`,
    [userId, id, input.name, input.code, input.instructor, input.color, input.credits, input.semester, input.targetHours],
  );
  return result.rowCount > 0 ? getCourse(userId, id) : null;
}

export async function deleteCourse(userId: string, id: string) {
  const db = await getDb();
  const result = await db.query('delete from courses where id = $2 and user_id = $1', [userId, id]);
  return result.rowCount > 0;
}

// --- exams -----------------------------------------------------------------

const EXAM_SELECT = `
  select e.id, e.title, e.exam_at as "examAt", e.duration_minutes::int as "durationMinutes",
         e.location, e.weight::int as weight, e.notes, e.course_id as "courseId",
         c.name as "courseName", c.color as "courseColor", e.created_at as "createdAt"
    from exams e
    left join courses c on c.id = e.course_id
   where e.user_id = $1`;

export async function listExams(userId: string, options: { upcomingOnly?: boolean; courseId?: string | null } = {}) {
  const params: unknown[] = [userId];
  let filter = '';
  if (options.upcomingOnly) filter += ' and e.exam_at >= now()';
  if (options.courseId) {
    params.push(options.courseId);
    filter += ` and e.course_id = $${params.length}`;
  }
  return query<Exam>(`${EXAM_SELECT}${filter} order by e.exam_at asc`, params);
}

export async function getExam(userId: string, id: string) {
  return queryOne<Exam>(`${EXAM_SELECT} and e.id = $2`, [userId, id]);
}

export async function createExam(userId: string, input: ExamInput) {
  return queryOne<{ id: string }>(
    `insert into exams (user_id, course_id, title, exam_at, duration_minutes, location, weight, notes)
     values ($1, $2, $3, $4, $5, $6, $7, $8) returning id`,
    [userId, input.courseId, input.title, input.examAt, input.durationMinutes, input.location, input.weight, input.notes],
  );
}

export async function updateExam(userId: string, id: string, input: ExamInput) {
  const db = await getDb();
  const result = await db.query(
    `update exams
        set course_id = $3, title = $4, exam_at = $5, duration_minutes = $6, location = $7, weight = $8, notes = $9
      where id = $2 and user_id = $1`,
    [userId, id, input.courseId, input.title, input.examAt, input.durationMinutes, input.location, input.weight, input.notes],
  );
  return result.rowCount > 0 ? getExam(userId, id) : null;
}

export async function deleteExam(userId: string, id: string) {
  const db = await getDb();
  const result = await db.query('delete from exams where id = $2 and user_id = $1', [userId, id]);
  return result.rowCount > 0;
}

// --- assignments -----------------------------------------------------------

const ASSIGNMENT_SELECT = `
  select a.id, a.title, a.details, a.due_at as "dueAt", a.status, a.priority,
         a.completed_at as "completedAt", a.course_id as "courseId",
         c.name as "courseName", c.color as "courseColor", a.created_at as "createdAt"
    from assignments a
    left join courses c on c.id = a.course_id
   where a.user_id = $1`;

export async function listAssignments(userId: string, options: { status?: string } = {}) {
  const params: unknown[] = [userId];
  let filter = '';
  if (options.status === 'open') filter = ` and a.status <> 'done'`;
  else if (options.status === 'done') filter = ` and a.status = 'done'`;
  else if (options.status === 'todo' || options.status === 'doing') {
    params.push(options.status);
    filter = ` and a.status = $2`;
  }
  return query<Assignment>(
    `${ASSIGNMENT_SELECT}${filter}
     order by (a.status = 'done') asc, a.due_at asc nulls last, a.created_at desc`,
    params,
  );
}

export async function getAssignment(userId: string, id: string) {
  return queryOne<Assignment>(`${ASSIGNMENT_SELECT} and a.id = $2`, [userId, id]);
}

export async function createAssignment(userId: string, input: AssignmentInput) {
  return queryOne<{ id: string }>(
    `insert into assignments (user_id, course_id, title, details, due_at, status, priority, completed_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8) returning id`,
    [userId, input.courseId, input.title, input.details, input.dueAt, input.status, input.priority,
     input.status === 'done' ? new Date().toISOString() : null],
  );
}

export async function updateAssignment(userId: string, id: string, input: AssignmentInput) {
  const db = await getDb();
  const result = await db.query(
    `update assignments
        set course_id = $3, title = $4, details = $5, due_at = $6, status = $7, priority = $8,
            completed_at = case when $7 = 'done' then coalesce(completed_at, now()) else null end
      where id = $2 and user_id = $1`,
    [userId, id, input.courseId, input.title, input.details, input.dueAt, input.status, input.priority],
  );
  return result.rowCount > 0 ? getAssignment(userId, id) : null;
}

export async function setAssignmentStatus(userId: string, id: string, status: AssignmentInput['status']) {
  const db = await getDb();
  const result = await db.query(
    `update assignments
        set status = $3,
            completed_at = case when $3 = 'done' then coalesce(completed_at, now()) else null end
      where id = $2 and user_id = $1`,
    [userId, id, status],
  );
  return result.rowCount > 0 ? getAssignment(userId, id) : null;
}

export async function deleteAssignment(userId: string, id: string) {
  const db = await getDb();
  const result = await db.query('delete from assignments where id = $2 and user_id = $1', [userId, id]);
  return result.rowCount > 0;
}

// --- study sessions --------------------------------------------------------

const SESSION_SELECT = `
  select s.id, s.studied_at as "studiedAt", s.minutes::int as minutes, s.focus::int as focus, s.notes,
         s.course_id as "courseId", c.name as "courseName", c.color as "courseColor"
    from study_sessions s
    left join courses c on c.id = s.course_id
   where s.user_id = $1`;

export async function listStudySessions(userId: string, options: { limit?: number; courseId?: string | null } = {}) {
  const limit = Math.min(Math.max(options.limit ?? 60, 1), 300);
  const params: unknown[] = [userId];
  let filter = '';
  if (options.courseId) {
    params.push(options.courseId);
    filter = ` and s.course_id = $2`;
  }
  params.push(limit);
  return query<StudySession>(`${SESSION_SELECT}${filter} order by s.studied_at desc limit $${params.length}`, params);
}

export async function createStudySession(userId: string, input: StudySessionInput) {
  return queryOne<{ id: string }>(
    `insert into study_sessions (user_id, course_id, studied_at, minutes, focus, notes)
     values ($1, $2, $3, $4, $5, $6) returning id`,
    [userId, input.courseId, input.studiedAt, input.minutes, input.focus, input.notes],
  );
}

export async function deleteStudySession(userId: string, id: string) {
  const db = await getDb();
  const result = await db.query('delete from study_sessions where id = $2 and user_id = $1', [userId, id]);
  return result.rowCount > 0;
}

// --- dashboard -------------------------------------------------------------

export function dayKey(value: string | Date, timeZone: string) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date(value));
}

export type Dashboard = {
  now: string;
  timezone: string;
  nextExam: Exam | null;
  upcomingExams: Exam[];
  dueSoon: Assignment[];
  stats: {
    minutesLast7Days: number;
    sessionsLast7Days: number;
    openAssignments: number;
    overdueAssignments: number;
    activeCourses: number;
    streakDays: number;
    totalMinutes: number;
  };
  hoursByCourse: { id: string | null; name: string; color: string; minutes: number }[];
  activity: { date: string; minutes: number }[];
  week: { date: string; minutes: number }[];
};

export async function getDashboard(userId: string, timeZone: string): Promise<Dashboard> {
  const now = new Date();
  const [courses, exams, assignments, totals, perCourse, recent] = await Promise.all([
    listCourses(userId),
    listExams(userId),
    listAssignments(userId, { status: 'open' }),
    query<{ total: number; last7: number; count7: number }>(
      `select coalesce(sum(minutes), 0)::int as total,
              coalesce(sum(case when studied_at >= now() - interval '7 days' then minutes else 0 end), 0)::int as last7,
              coalesce(count(case when studied_at >= now() - interval '7 days' then 1 end), 0)::int as count7
         from study_sessions where user_id = $1`,
      [userId],
    ),
    query<{ id: string | null; name: string; color: string; minutes: number }>(
      `select c.id, c.name, c.color, coalesce(sum(s.minutes), 0)::int as minutes
         from courses c
         left join study_sessions s on s.course_id = c.id and s.user_id = c.user_id
        where c.user_id = $1 and c.archived = false
        group by c.id, c.name, c.color
        order by minutes desc`,
      [userId],
    ),
    query<{ studiedAt: string; minutes: number; courseId: string | null }>(
      `select studied_at as "studiedAt", minutes::int as minutes, course_id as "courseId"
         from study_sessions
        where user_id = $1 and studied_at >= now() - interval '120 days'`,
      [userId],
    ),
  ]);

  const unattached = recent.filter((row) => !row.courseId).reduce((sum, row) => sum + row.minutes, 0);
  const byCourse = [...perCourse];
  if (unattached > 0) byCourse.push({ id: null, name: 'بدون مقرر', color: '#94A3B8', minutes: unattached });

  const perDay = new Map<string, number>();
  for (const row of recent) {
    const key = dayKey(row.studiedAt, timeZone);
    perDay.set(key, (perDay.get(key) ?? 0) + row.minutes);
  }

  const activity: { date: string; minutes: number }[] = [];
  const week: { date: string; minutes: number }[] = [];
  for (let offset = 13; offset >= 0; offset -= 1) {
    const key = dayKey(new Date(now.getTime() - offset * 86400000), timeZone);
    const minutes = perDay.get(key) ?? 0;
    activity.push({ date: key, minutes });
    if (offset <= 6) week.push({ date: key, minutes });
  }

  let streakDays = 0;
  for (let offset = 0; offset < 120; offset += 1) {
    const key = dayKey(new Date(now.getTime() - offset * 86400000), timeZone);
    if ((perDay.get(key) ?? 0) > 0) streakDays += 1;
    else if (offset > 0) break;
  }

  const upcoming = exams.filter((exam) => new Date(exam.examAt).getTime() >= now.getTime());
  const overdue = assignments.filter((item) => item.dueAt && new Date(item.dueAt).getTime() < now.getTime());

  return {
    now: now.toISOString(),
    timezone: timeZone,
    nextExam: upcoming[0] ?? null,
    upcomingExams: upcoming.slice(0, 4),
    dueSoon: assignments.slice(0, 8),
    stats: {
      minutesLast7Days: totals[0]?.last7 ?? 0,
      sessionsLast7Days: totals[0]?.count7 ?? 0,
      openAssignments: assignments.length,
      overdueAssignments: overdue.length,
      activeCourses: courses.length,
      streakDays,
      totalMinutes: totals[0]?.total ?? 0,
    },
    hoursByCourse: byCourse,
    activity,
    week,
  };
}
