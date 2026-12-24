-- مُذاكرة / Mudhakara — schema
-- Portable Postgres (works on PG 14+, Neon, Supabase, RDS, and the embedded
-- PGlite engine used for local development). Idempotent: safe to re-run.

CREATE TABLE IF NOT EXISTS users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text        NOT NULL,
  email         text        NOT NULL,
  password_hash text        NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);
-- Emails are compared case-insensitively without requiring the citext extension.
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_key ON users (lower(email));

CREATE TABLE IF NOT EXISTS sessions (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text        NOT NULL UNIQUE,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);
CREATE INDEX IF NOT EXISTS sessions_expires_idx ON sessions (expires_at);

CREATE TABLE IF NOT EXISTS courses (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name         text        NOT NULL,
  code         text,
  instructor   text,
  color        text        NOT NULL DEFAULT '#0E7A5F',
  credits      smallint,
  semester     text,
  target_hours numeric(5,1) NOT NULL DEFAULT 0,
  archived     boolean     NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS courses_user_idx ON courses (user_id);

CREATE TABLE IF NOT EXISTS exams (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id        uuid        REFERENCES courses(id) ON DELETE SET NULL,
  title            text        NOT NULL,
  exam_at          timestamptz NOT NULL,
  duration_minutes smallint,
  location         text,
  weight           smallint,
  notes            text,
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS exams_user_time_idx ON exams (user_id, exam_at);

CREATE TABLE IF NOT EXISTS assignments (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id    uuid        REFERENCES courses(id) ON DELETE SET NULL,
  title        text        NOT NULL,
  details      text,
  due_at       timestamptz,
  status       text        NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'doing', 'done')),
  priority     text        NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high')),
  completed_at timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS assignments_user_due_idx ON assignments (user_id, due_at);

CREATE TABLE IF NOT EXISTS study_sessions (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id  uuid        REFERENCES courses(id) ON DELETE SET NULL,
  studied_at timestamptz NOT NULL,
  minutes    integer     NOT NULL CHECK (minutes > 0 AND minutes <= 1440),
  focus      smallint    NOT NULL DEFAULT 3 CHECK (focus BETWEEN 1 AND 5),
  notes      text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS study_sessions_user_time_idx ON study_sessions (user_id, studied_at DESC);
