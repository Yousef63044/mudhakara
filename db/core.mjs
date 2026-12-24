// Connection layer shared by the Next.js server and the CLI scripts.
//
//   DATABASE_URL set  -> a real Postgres server via `pg` (Neon, Supabase, RDS,
//                        a local `postgres` install, anything speaking the wire
//                        protocol).
//   DATABASE_URL unset-> PGlite, Postgres 16 compiled to WebAssembly, persisted
//                        to .data/pglite. Same SQL dialect, no server to install.
//
// Both drivers are normalised to { query, exec, close, driver } so the rest of
// the codebase (and db/schema.sql) never has to care which one is running.
import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);

function schemaPath() {
  const candidates = [
    path.join(here, 'schema.sql'),
    path.join(process.cwd(), 'db', 'schema.sql'),
    path.join(process.cwd(), '..', 'db', 'schema.sql'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error(`db/schema.sql not found (looked in: ${candidates.join(', ')})`);
}

export async function connect(options = {}) {
  const url = String(options.databaseUrl ?? process.env.DATABASE_URL ?? '').trim();

  if (url) {
    const { default: pg } = await import('pg');
    const needsSsl = /sslmode=(require|verify-ca|verify-full)/.test(url) || /neon\.tech|supabase\.co|render\.com/.test(url);
    const pool = new pg.Pool({
      connectionString: url,
      max: Number(process.env.PGPOOL_MAX || 5),
      ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
    });
    pool.on('error', (err) => console.error('[db] idle client error', err.message));
    return {
      driver: 'postgres',
      target: url.replace(/\/\/[^@]*@/, '//***@'),
      async query(text, params = []) {
        const result = await pool.query(text, params);
        return { rows: result.rows, rowCount: result.rowCount ?? result.rows.length };
      },
      async exec(sql) { await pool.query(sql); },
      async close() { await pool.end(); },
    };
  }

  const { PGlite } = await import('@electric-sql/pglite');
  const dataDir = options.dataDir || process.env.PGLITE_DIR || path.join(process.cwd(), '.data', 'pglite');
  fs.mkdirSync(dataDir, { recursive: true });
  const pglite = await PGlite.create(dataDir);
  return {
    driver: 'pglite',
    target: dataDir,
    async query(text, params = []) {
      const result = await pglite.query(text, params);
      return { rows: result.rows, rowCount: result.affectedRows ?? result.rows.length };
    },
    async exec(sql) { await pglite.exec(sql); },
    async close() { await pglite.close(); },
  };
}

export async function ensureSchema(db) {
  const sql = fs.readFileSync(schemaPath(), 'utf8');
  await db.exec(sql);
}

export async function dropAll(db) {
  await db.exec(`
    DROP TABLE IF EXISTS study_sessions, assignments, exams, courses, sessions, users CASCADE;
  `);
}

// ---------------------------------------------------------------------------
// Demo data: a realistic third-year CS semester, dated relative to `now` so a
// fresh clone always has a live dashboard (an exam three days out, work due
// tomorrow, three weeks of logged study hours).
// ---------------------------------------------------------------------------

const DEMO_EMAIL = 'demo@mudhakara.app';
const DEMO_PASSWORD = 'Demo1234!';

function makeRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const COURSES = [
  { name: 'هياكل البيانات والخوارزميات', code: 'CS201', instructor: 'د. هبة الشريف', color: '#0E7A5F', credits: 3, target: 24 },
  { name: 'قواعد البيانات', code: 'CS205', instructor: 'د. مصطفى كامل', color: '#2563EB', credits: 3, target: 20 },
  { name: 'تطوير الويب المتقدم', code: 'CS310', instructor: 'م. نور الهدى', color: '#D97706', credits: 3, target: 28 },
  { name: 'الجبر الخطي', code: 'MA110', instructor: 'د. سارة منصور', color: '#7C3AED', credits: 3, target: 16 },
  { name: 'مقدمة في الذكاء الاصطناعي', code: 'CS320', instructor: 'د. أحمد فتحي', color: '#DB2777', credits: 3, target: 18 },
];

const EXAMS = [
  { course: 'CS201', title: 'امتحان منتصف الفصل', inDays: 3, hour: 10, minute: 0, minutes: 90, location: 'قاعة 204 — مبنى الحاسبات', weight: 30 },
  { course: 'MA110', title: 'كويز 4 — التحويلات الخطية', inDays: 6, hour: 8, minute: 30, minutes: 45, location: 'قاعة 12', weight: 10 },
  { course: 'CS205', title: 'اختبار عملي — SQL', inDays: 12, hour: 12, minute: 0, minutes: 120, location: 'معمل الحاسب 3', weight: 20 },
  { course: 'CS310', title: 'الامتحان النهائي', inDays: 26, hour: 9, minute: 0, minutes: 120, location: 'قاعة 101', weight: 40 },
];

const ASSIGNMENTS = [
  { course: 'CS310', title: 'تسليم مشروع الواجهة الأمامية', dueInDays: 1, dueHour: 23, dueMinute: 59, status: 'doing', priority: 'high', details: 'المرحلة الثانية: لوحة التحكم والصفحات المرتبطة بالـ API.' },
  { course: 'CS205', title: 'واجب 5 — تطبيع قواعد البيانات', dueInDays: 2, dueHour: 12, dueMinute: 0, status: 'todo', priority: 'high', details: 'تحويل مخطط مكتبة إلى 3NF مع شرح كل خطوة.' },
  { course: 'CS201', title: 'تحليل تعقيد الخوارزميات', dueInDays: 4, dueHour: 18, dueMinute: 0, status: 'todo', priority: 'normal', details: 'مسائل 4-2 حتى 4-9 من الفصل الرابع.' },
  { course: 'MA110', title: 'مسائل الفصل السابع', dueInDays: -1, dueHour: 23, dueMinute: 59, status: 'todo', priority: 'high', details: 'تمارين 7.3 و 7.4.' },
  { course: 'CS320', title: 'تقرير عن خوارزمية A*', dueInDays: 7, dueHour: 20, dueMinute: 0, status: 'doing', priority: 'normal', details: 'مقارنة بين BFS و A* على شبكة 20×20.' },
  { course: 'CS205', title: 'مشروع قاعدة بيانات المكتبة', dueInDays: 14, dueHour: 23, dueMinute: 59, status: 'todo', priority: 'normal', details: 'تصميم + تنفيذ + استعلامات تقارير.' },
  { course: 'CS201', title: 'تنفيذ شجرة AVL', dueInDays: -3, dueHour: 18, dueMinute: 0, status: 'done', priority: 'normal', details: 'تنفيذ بلغة C++ مع اختبارات.' },
  { course: 'CS310', title: 'مراجعة كود الزميل', dueInDays: 9, dueHour: 16, dueMinute: 0, status: 'todo', priority: 'low', details: 'مراجعة pull request على GitHub.' },
];

const SESSION_NOTES = [
  'حل مسائل من الفصل الرابع',
  'مراجعة محاضرة الأسبوع',
  'تجربة استعلامات JOIN',
  'قراءة سلايدات + تلخيص',
  'تدريب على أسئلة سنوات سابقة',
  'بناء جزء من المشروع',
  'شرح ذاتي بصوت عالٍ',
];

function atLocal(base, daysOffset, hour, minute = 0) {
  const d = new Date(base);
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, minute, 0, 0);
  return d;
}

export async function seedDemo(db, { now = new Date(), force = false } = {}) {
  const existing = await db.query('select id from users where lower(email) = lower($1)', [DEMO_EMAIL]);
  let userId = existing.rows[0]?.id;
  let userCreated = false;

  if (!userId) {
    const { hashPassword } = await import('../lib/password.mjs');
    const inserted = await db.query(
      'insert into users (name, email, password_hash) values ($1, $2, $3) returning id',
      ['يوسف أحمد', DEMO_EMAIL, hashPassword(DEMO_PASSWORD)],
    );
    userId = inserted.rows[0].id;
    userCreated = true;
  }

  const already = await db.query('select 1 from courses where user_id = $1 limit 1', [userId]);
  if (already.rows.length > 0 && !force) {
    return { userId, userCreated, seeded: false, email: DEMO_EMAIL, password: DEMO_PASSWORD };
  }

  if (force) {
    await db.query('delete from study_sessions where user_id = $1', [userId]);
    await db.query('delete from assignments where user_id = $1', [userId]);
    await db.query('delete from exams where user_id = $1', [userId]);
    await db.query('delete from courses where user_id = $1', [userId]);
  }

  const courseIds = {};
  for (const course of COURSES) {
    const res = await db.query(
      `insert into courses (user_id, name, code, instructor, color, credits, semester, target_hours)
       values ($1, $2, $3, $4, $5, $6, $7, $8) returning id`,
      [userId, course.name, course.code, course.instructor, course.color, course.credits, 'خريف 2026', course.target],
    );
    courseIds[course.code] = res.rows[0].id;
  }

  for (const exam of EXAMS) {
    await db.query(
      `insert into exams (user_id, course_id, title, exam_at, duration_minutes, location, weight)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [userId, courseIds[exam.course], exam.title, atLocal(now, exam.inDays, exam.hour, exam.minute).toISOString(), exam.minutes, exam.location, exam.weight],
    );
  }

  for (const item of ASSIGNMENTS) {
    const completedAt = item.status === 'done' ? atLocal(now, item.dueInDays, item.dueHour, item.dueMinute).toISOString() : null;
    await db.query(
      `insert into assignments (user_id, course_id, title, details, due_at, status, priority, completed_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [userId, courseIds[item.course], item.title, item.details,
       atLocal(now, item.dueInDays, item.dueHour, item.dueMinute).toISOString(),
       item.status, item.priority, completedAt],
    );
  }

  const random = makeRandom(20260505);
  const codes = Object.keys(courseIds);
  const weights = [0.3, 0.22, 0.24, 0.12, 0.12];
  let sessionCount = 0;
  for (let day = 20; day >= 0; day -= 1) {
    const weekday = atLocal(now, -day, 12).getDay();
    const perDay = weekday === 5 ? 0 : weekday === 6 ? (random() < 0.5 ? 2 : 1) : random() < 0.3 ? 3 : random() < 0.75 ? 2 : 1;
    for (let i = 0; i < perDay; i += 1) {
      const roll = random();
      let acc = 0;
      let pick = codes[0];
      for (let c = 0; c < codes.length; c += 1) {
        acc += weights[c];
        if (roll <= acc) { pick = codes[c]; break; }
      }
      const minutes = [25, 30, 45, 50, 60, 75, 90, 105][Math.floor(random() * 8)];
      const hour = 9 + Math.floor(random() * 12);
      await db.query(
        `insert into study_sessions (user_id, course_id, studied_at, minutes, focus, notes)
         values ($1, $2, $3, $4, $5, $6)`,
        [userId, courseIds[pick], atLocal(now, -day, hour, Math.floor(random() * 4) * 15).toISOString(),
         minutes, 2 + Math.floor(random() * 4), random() < 0.5 ? SESSION_NOTES[Math.floor(random() * SESSION_NOTES.length)] : null],
      );
      sessionCount += 1;
    }
  }

  return { userId, userCreated, seeded: true, email: DEMO_EMAIL, password: DEMO_PASSWORD, courses: COURSES.length, exams: EXAMS.length, assignments: ASSIGNMENTS.length, sessions: sessionCount };
}

export { DEMO_EMAIL, DEMO_PASSWORD };
