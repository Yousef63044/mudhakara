import { connect, ensureSchema, seedDemo } from '../db/core.mjs';

const db = await connect();
await ensureSchema(db);
const result = await seedDemo(db);
console.log(result.seeded ? 'demo data seeded' : 'demo user already has data, nothing inserted');
console.log(`login: ${result.email} / ${result.password}`);
if (result.seeded) {
  console.log(`inserted ${result.courses} courses, ${result.exams} exams, ${result.assignments} assignments, ${result.sessions} study sessions`);
}
await db.close();
