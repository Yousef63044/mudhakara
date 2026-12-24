// Unit tests for the pieces that are pure logic: password hashing and the
// demo-data seeder (schema + idempotency), run against a throwaway database.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { hashPassword, verifyPassword, randomToken, sha256 } from '../lib/password.mjs';
import { connect, ensureSchema, seedDemo } from '../db/core.mjs';

test('passwords hash with a unique salt and verify correctly', () => {
  const a = hashPassword('Demo1234!');
  const b = hashPassword('Demo1234!');
  assert.notEqual(a, b, 'two hashes of the same password differ (random salt)');
  assert.ok(!a.includes('Demo1234!'), 'the plain password is never stored');
  assert.match(a, /^scrypt\$\d+\$\d+\$\d+\$/);
  assert.equal(verifyPassword('Demo1234!', a), true);
  assert.equal(verifyPassword('demo1234!', a), false);
  assert.equal(verifyPassword('Demo1234!', 'garbage'), false);
});

test('session tokens are random and stored only as a hash', () => {
  const token = randomToken(32);
  assert.ok(token.length >= 40);
  assert.notEqual(token, randomToken(32));
  assert.equal(sha256(token).length, 64);
  assert.notEqual(sha256(token), token);
});

test('schema applies cleanly and demo seeding is idempotent', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mudhakara-test-'));
  const db = await connect({ dataDir });
  try {
    await ensureSchema(db);
    await ensureSchema(db); // re-running the schema must not throw

    const first = await seedDemo(db);
    assert.equal(first.seeded, true);
    assert.equal(first.courses, 5);
    assert.ok(first.sessions > 15);

    const second = await seedDemo(db);
    assert.equal(second.seeded, false, 'a second seed leaves existing data alone');

    const counts = await db.query(`
      select (select count(*)::int from users) as users,
             (select count(*)::int from courses) as courses,
             (select count(*)::int from exams) as exams,
             (select count(*)::int from assignments) as assignments,
             (select count(*)::int from study_sessions) as sessions
    `);
    assert.deepEqual(counts.rows[0], { users: 1, courses: 5, exams: 4, assignments: 8, sessions: first.sessions });

    // Deleting a course keeps its study history (course_id becomes null).
    const course = await db.query('select id from courses limit 1');
    const before = await db.query('select count(*)::int as n from study_sessions where course_id = $1', [course.rows[0].id]);
    await db.query('delete from courses where id = $1', [course.rows[0].id]);
    const after = await db.query('select count(*)::int as n from study_sessions where course_id is null');
    assert.equal(after.rows[0].n, before.rows[0].n);
  } finally {
    await db.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
