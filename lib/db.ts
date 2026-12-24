// Server-only database access. One cached connection per process; the schema is
// applied on first use so `npm run dev` works on an empty database.
type Row = Record<string, unknown>;

export type Db = {
  driver: 'postgres' | 'pglite';
  target: string;
  query: (text: string, params?: unknown[]) => Promise<{ rows: Row[]; rowCount: number }>;
  exec: (sql: string) => Promise<void>;
  close: () => Promise<void>;
};

const globalForDb = globalThis as unknown as { __mudhakaraDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  if (!globalForDb.__mudhakaraDb) {
    globalForDb.__mudhakaraDb = (async () => {
      const core = await import('../db/core.mjs');
      const db = (await core.connect()) as Db;
      await core.ensureSchema(db);
      return db;
    })().catch((error) => {
      globalForDb.__mudhakaraDb = undefined;
      throw error;
    });
  }
  return globalForDb.__mudhakaraDb;
}

export async function query<T = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
  const db = await getDb();
  const result = await db.query(sql, params);
  return result.rows as T[];
}

export async function queryOne<T = Row>(sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

export const DEMO_ACCOUNT = { email: 'demo@mudhakara.app', password: 'Demo1234!' };
