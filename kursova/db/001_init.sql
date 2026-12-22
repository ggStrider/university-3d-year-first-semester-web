CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE TABLE departments (id serial PRIMARY KEY, name text NOT NULL UNIQUE);
CREATE TABLE users (
  id serial PRIMARY KEY,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student','teacher','admin'))
);
CREATE TABLE teachers (
  user_id int PRIMARY KEY REFERENCES users ON DELETE CASCADE,
  department_id int NOT NULL REFERENCES departments
);
CREATE TABLE disciplines (id serial PRIMARY KEY, name text NOT NULL UNIQUE);
CREATE TABLE teacher_disciplines (
  teacher_id int REFERENCES teachers ON DELETE CASCADE,
  discipline_id int REFERENCES disciplines ON DELETE CASCADE,
  PRIMARY KEY (teacher_id, discipline_id)
);
CREATE TABLE slots (
  id serial PRIMARY KEY,
  teacher_id int NOT NULL REFERENCES teachers ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  format text NOT NULL CHECK (format IN ('online','offline')),
  CHECK (ends_at > starts_at),
  EXCLUDE USING gist (teacher_id WITH =, tstzrange(starts_at, ends_at) WITH &&)
);
CREATE TABLE bookings (
  id serial PRIMARY KEY,
  slot_id int NOT NULL REFERENCES slots,
  student_id int NOT NULL REFERENCES users,
  topic text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','cancelled')),
  idempotency_key text NOT NULL,
  UNIQUE (student_id, idempotency_key)
);
CREATE UNIQUE INDEX one_active_booking ON bookings (slot_id) WHERE status = 'active';
CREATE INDEX slots_starts ON slots (starts_at);
