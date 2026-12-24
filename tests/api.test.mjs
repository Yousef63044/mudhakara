// End-to-end API test against a running server.
//   npm run build && npm start   (in one terminal)
//   npm run test:api             (in another)
// Every request goes through the same JSON API the UI uses.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const stamp = Date.now();
const account = { name: 'طالب اختبار', email: `test-${stamp}@example.com`, password: 'TestPass123' };

let cookie = '';

async function call(path, { method = 'GET', body, withCookie = true } = {}) {
  const headers = { 'x-timezone': 'Africa/Cairo' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (withCookie && cookie) headers.cookie = cookie;
  const response = await fetch(BASE + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  const json = text ? JSON.parse(text) : null;
  const setCookie = response.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  return { status: response.status, json };
}

test('registration, session and profile', async () => {
  const registered = await call('/api/auth/register', { method: 'POST', body: account });
  assert.equal(registered.status, 201);
  assert.equal(registered.json.user.email, account.email);
  assert.ok(cookie.startsWith('mudhakara_session='), 'session cookie set');

  const me = await call('/api/auth/me');
  assert.equal(me.json.user.name, account.name);
});

test('rejects a duplicate email and a weak password', async () => {
  const duplicate = await call('/api/auth/register', { method: 'POST', body: account });
  assert.equal(duplicate.status, 409);

  const weak = await call('/api/auth/register', {
    method: 'POST',
    body: { name: 'ضعيف', email: `weak-${stamp}@example.com`, password: 'short' },
  });
  assert.equal(weak.status, 422);
  assert.ok(weak.json.error.fields.password);
});

test('rejects unauthenticated access', async () => {
  const anonymous = await call('/api/courses', { withCookie: false });
  assert.equal(anonymous.status, 401);
});

test('courses, exams, assignments and study sessions round-trip', async () => {
  const course = await call('/api/courses', {
    method: 'POST',
    body: { name: 'قواعد البيانات', code: 'CS205', instructor: 'د. مصطفى', color: '#2563EB', credits: 3, targetHours: 50 },
  });
  assert.equal(course.status, 201);
  const courseId = course.json.course.id;

  const invalid = await call('/api/courses', { method: 'POST', body: { name: '' } });
  assert.equal(invalid.status, 422);

  const examAt = new Date(Date.now() + 3 * 86_400_000).toISOString();
  const exam = await call('/api/exams', {
    method: 'POST',
    body: { title: 'اختبار عملي', courseId, examAt, durationMinutes: 90, location: 'معمل 3', weight: 20 },
  });
  assert.equal(exam.status, 201);
  assert.equal(exam.json.exam.courseName, 'قواعد البيانات');

  const assignment = await call('/api/assignments', {
    method: 'POST',
    body: { title: 'واجب التطبيع', courseId, dueAt: examAt, status: 'todo', priority: 'high' },
  });
  assert.equal(assignment.status, 201);

  const session = await call('/api/study-sessions', {
    method: 'POST',
    body: { courseId, studiedAt: new Date().toISOString(), minutes: 75, focus: 4, notes: 'مراجعة JOIN' },
  });
  assert.equal(session.status, 201);

  const dashboard = await call('/api/dashboard');
  assert.equal(dashboard.status, 200);
  assert.equal(dashboard.json.nextExam.title, 'اختبار عملي');
  assert.equal(dashboard.json.stats.activeCourses, 1);
  assert.ok(dashboard.json.stats.minutesLast7Days >= 75);
  const row = dashboard.json.hoursByCourse.find((entry) => entry.id === courseId);
  assert.equal(row.minutes, 75);

  const moved = await call(`/api/assignments/${assignment.json.assignment.id}`, {
    method: 'PATCH',
    body: { status: 'done' },
  });
  assert.equal(moved.status, 200);
  assert.equal(moved.json.assignment.status, 'done');
  assert.ok(moved.json.assignment.completedAt);

  const open = await call('/api/assignments?status=open');
  assert.equal(open.json.assignments.length, 0);

  const removed = await call(`/api/exams/${exam.json.exam.id}`, { method: 'DELETE' });
  assert.equal(removed.status, 200);

  const afterDelete = await call('/api/dashboard');
  assert.equal(afterDelete.json.nextExam, null);
});

test('cross-user access is refused', async () => {
  const stolen = await call('/api/courses', { method: 'POST', body: { name: 'مقرر مؤقت' } });
  const id = stolen.json.course.id;

  const otherCookie = cookie;
  cookie = '';
  await call('/api/auth/register', {
    method: 'POST',
    body: { name: 'مستخدم آخر', email: `other-${stamp}@example.com`, password: 'TestPass123' },
  });
  const attempt = await call(`/api/courses/${id}`, { method: 'DELETE' });
  assert.equal(attempt.status, 404);

  cookie = otherCookie;
  const stillThere = await call(`/api/courses/${id}`);
  assert.equal(stillThere.status, 200);
});

test('login, logout and the demo account', async () => {
  const fresh = await call('/api/auth/login', { method: 'POST', body: { email: account.email, password: account.password } });
  assert.equal(fresh.status, 200);

  const wrong = await call('/api/auth/login', { method: 'POST', body: { email: account.email, password: 'nope-nope-1' } });
  assert.equal(wrong.status, 401);

  const demo = await call('/api/auth/demo', { method: 'POST', body: {} });
  assert.equal(demo.status, 200);
  assert.ok(demo.json.user.email === 'demo@mudhakara.app');

  const demoDashboard = await call('/api/dashboard');
  assert.ok(demoDashboard.json.stats.activeCourses >= 5);
  assert.ok(demoDashboard.json.nextExam, 'demo account has an upcoming exam');

  const out = await call('/api/auth/logout', { method: 'POST', body: {} });
  assert.equal(out.status, 200);
  const me = await call('/api/auth/me');
  assert.equal(me.json.user, null);
});
