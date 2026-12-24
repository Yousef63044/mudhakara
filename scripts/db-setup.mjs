import { connect, ensureSchema } from '../db/core.mjs';

const db = await connect();
await ensureSchema(db);
const { rows } = await db.query(`
  select (select count(*)::int from users) as users,
         (select count(*)::int from courses) as courses,
         (select count(*)::int from study_sessions) as sessions
`);
console.log(`schema ready on ${db.driver} (${db.target})`);
console.log(`rows: ${JSON.stringify(rows[0])}`);
await db.close();
