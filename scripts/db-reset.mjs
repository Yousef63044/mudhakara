import { connect, ensureSchema, dropAll, seedDemo } from '../db/core.mjs';

const db = await connect();
await dropAll(db);
await ensureSchema(db);
const result = await seedDemo(db, { force: true });
console.log(`database reset on ${db.driver} (${db.target})`);
console.log(`login: ${result.email} / ${result.password}`);
await db.close();
