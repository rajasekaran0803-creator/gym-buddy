CREATE TABLE IF NOT EXISTS trainers (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS clients (
  id SERIAL PRIMARY KEY,
  trainer_id INT NOT NULL REFERENCES trainers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  goal TEXT,
  weight_kg NUMERIC(5,1),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  trainer_id INT NOT NULL REFERENCES trainers(id) ON DELETE CASCADE,
  client_id INT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  starts_at TIMESTAMPTZ NOT NULL,
  duration_min INT NOT NULL DEFAULT 60,
  focus TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','done','cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_clients_trainer ON clients(trainer_id);
CREATE INDEX IF NOT EXISTS idx_sessions_trainer_time ON sessions(trainer_id, starts_at);

ALTER TABLE clients ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS password_hash TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_clients_email ON clients (lower(email)) WHERE email IS NOT NULL;

CREATE TABLE IF NOT EXISTS plans (
  id SERIAL PRIMARY KEY,
  trainer_id INT NOT NULL REFERENCES trainers(id) ON DELETE CASCADE,
  client_id INT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('workout','diet')),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_plans_client ON plans(client_id, type);

-- Structured weekly workout plan (one row per client per weekday, Monday = 0)
CREATE TABLE IF NOT EXISTS workout_days (
  id SERIAL PRIMARY KEY,
  trainer_id INT NOT NULL REFERENCES trainers(id) ON DELETE CASCADE,
  client_id INT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  weekday INT NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  title TEXT NOT NULL DEFAULT '',
  is_rest BOOLEAN NOT NULL DEFAULT false,
  UNIQUE (client_id, weekday)
);

CREATE TABLE IF NOT EXISTS workout_exercises (
  id SERIAL PRIMARY KEY,
  day_id INT NOT NULL REFERENCES workout_days(id) ON DELETE CASCADE,
  position INT NOT NULL DEFAULT 0,
  name TEXT NOT NULL,
  muscle TEXT NOT NULL DEFAULT 'Other',
  equipment TEXT NOT NULL DEFAULT '',
  sets INT NOT NULL DEFAULT 3 CHECK (sets BETWEEN 1 AND 20),
  reps TEXT NOT NULL DEFAULT '10'
);

-- A tick on one exercise for one calendar date (the member's local date)
CREATE TABLE IF NOT EXISTS exercise_done (
  exercise_id INT NOT NULL REFERENCES workout_exercises(id) ON DELETE CASCADE,
  client_id INT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  done_on DATE NOT NULL,
  PRIMARY KEY (exercise_id, done_on)
);

-- Phase 1 features: gym branding, per-set logs, exercise notes
ALTER TABLE trainers ADD COLUMN IF NOT EXISTS gym_name TEXT;
ALTER TABLE trainers ADD COLUMN IF NOT EXISTS logo TEXT;

CREATE TABLE IF NOT EXISTS set_logs (
  client_id INT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  exercise_name TEXT NOT NULL,
  done_on DATE NOT NULL,
  set_no INT NOT NULL CHECK (set_no BETWEEN 1 AND 20),
  weight_kg NUMERIC(6,2) NOT NULL CHECK (weight_kg >= 0 AND weight_kg <= 1000),
  reps INT NOT NULL CHECK (reps BETWEEN 0 AND 1000),
  PRIMARY KEY (client_id, exercise_name, done_on, set_no)
);

CREATE TABLE IF NOT EXISTS exercise_notes (
  id SERIAL PRIMARY KEY,
  client_id INT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  exercise_name TEXT NOT NULL,
  sender TEXT NOT NULL CHECK (sender IN ('trainer','client')),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notes_client_ex ON exercise_notes (client_id, exercise_name, created_at);

-- Exercise demos: optional trainer video link per exercise
ALTER TABLE workout_exercises ADD COLUMN IF NOT EXISTS demo_url TEXT NOT NULL DEFAULT '';
