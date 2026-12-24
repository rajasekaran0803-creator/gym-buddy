require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const { z } = require("zod");
const rateLimit = require("express-rate-limit");
const db = require("./db");
const { signToken, requireAuth, requireClient } = require("./auth");

const app = express();
app.set("trust proxy", 1);
// Optional: set CORS_ORIGIN (comma-separated, e.g. https://yourname.github.io) so only your website can call the API from a browser.
app.use(cors(process.env.CORS_ORIGIN ? { origin: process.env.CORS_ORIGIN.split(",").map((o) => o.trim()) } : undefined));
// Larger limit only so a small gym logo (sent as text) fits; the logo itself is capped at ~300 KB.
app.use(express.json({ limit: "600kb" }));

const validate = (schema) => (req, res, next) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid input", details: parsed.error.flatten().fieldErrors });
  }
  req.body = parsed.data;
  next();
};

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Slow down password guessing and mass sign-ups from one address
app.use("/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false, message: { error: "Too many attempts. Try again in a few minutes." } }));

app.get("/health", (req, res) => res.json({ status: "ok", version: "1.0.0" }));

const registerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
});

app.post("/auth/register", validate(registerSchema), wrap(async (req, res) => {
  const { name, email, password } = req.body;
  const clash = await db.query("SELECT 1 FROM clients WHERE lower(email) = lower($1)", [email]);
  if (clash.rowCount) return res.status(409).json({ error: "Email already registered" });
  const hash = await bcrypt.hash(password, 10);
  try {
    const { rows } = await db.query(
      "INSERT INTO trainers (name, email, password_hash) VALUES ($1, lower($2), $3) RETURNING id, name, email",
      [name, email, hash]
    );
    res.status(201).json({ token: signToken(rows[0].id, "trainer"), role: "trainer", trainer: rows[0] });
  } catch (e) {
    if (e.code === "23505") return res.status(409).json({ error: "Email already registered" });
    throw e;
  }
}));

const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1), role: z.enum(["trainer", "client"]).optional() });

app.post("/auth/login", validate(loginSchema), wrap(async (req, res) => {
  const { email, password, role } = req.body;
  const t = role === "client" ? null : (await db.query("SELECT * FROM trainers WHERE email = lower($1)", [email])).rows[0];
  if (t && (await bcrypt.compare(password, t.password_hash))) {
    return res.json({ token: signToken(t.id, "trainer"), role: "trainer", user: { id: t.id, name: t.name, email: t.email } });
  }
  const c = role === "trainer" ? null : (await db.query("SELECT * FROM clients WHERE lower(email) = lower($1) AND password_hash IS NOT NULL", [email])).rows[0];
  if (c && (await bcrypt.compare(password, c.password_hash))) {
    return res.json({ token: signToken(c.id, "client"), role: "client", user: { id: c.id, name: c.name, email: c.email } });
  }
  res.status(401).json({ error: "Wrong email or password" });
}));

const clientSchema = z.object({
  name: z.string().min(1),
  phone: z
    .string()
    .trim()
    .max(25)
    .refine((v) => v === "" || /^\+?[0-9][0-9 ()-]{6,20}$/.test(v), "Phone must be digits, with the country code like +971 50 123 4567")
    .optional()
    .nullable(),
  goal: z.string().optional().nullable(),
  weight_kg: z.number().positive().optional().nullable(),
  notes: z.string().optional().nullable(),
});

app.get("/clients", requireAuth, wrap(async (req, res) => {
  const { rows } = await db.query(
    `SELECT c.id, c.trainer_id, c.name, c.phone, c.goal, c.weight_kg, c.notes, c.email, c.created_at,
       (SELECT min(starts_at) FROM sessions s
         WHERE s.client_id = c.id AND s.status = 'scheduled' AND s.starts_at >= now()) AS next_session
     FROM clients c WHERE c.trainer_id = $1 ORDER BY c.name`,
    [req.trainerId]
  );
  res.json(rows);
}));

app.get("/clients/:id", requireAuth, wrap(async (req, res) => {
  const { rows } = await db.query("SELECT id, trainer_id, name, phone, goal, weight_kg, notes, email, created_at FROM clients WHERE id = $1 AND trainer_id = $2", [req.params.id, req.trainerId]);
  if (!rows[0]) return res.status(404).json({ error: "Client not found" });
  const sessions = await db.query(
    "SELECT * FROM sessions WHERE client_id = $1 AND trainer_id = $2 ORDER BY starts_at DESC",
    [req.params.id, req.trainerId]
  );
  res.json({ ...rows[0], sessions: sessions.rows });
}));

app.post("/clients", requireAuth, validate(clientSchema), wrap(async (req, res) => {
  const { name, phone, goal, weight_kg, notes } = req.body;
  const { rows } = await db.query(
    "INSERT INTO clients (trainer_id, name, phone, goal, weight_kg, notes) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, trainer_id, name, phone, goal, weight_kg, notes, email, created_at",
    [req.trainerId, name, phone || null, goal ?? null, weight_kg ?? null, notes ?? null]
  );
  res.status(201).json(rows[0]);
}));

app.put("/clients/:id", requireAuth, validate(clientSchema), wrap(async (req, res) => {
  const { name, phone, goal, weight_kg, notes } = req.body;
  const { rows } = await db.query(
    `UPDATE clients SET name=$1, phone=$2, goal=$3, weight_kg=$4, notes=$5
     WHERE id=$6 AND trainer_id=$7 RETURNING id, trainer_id, name, phone, goal, weight_kg, notes, email, created_at`,
    [name, phone || null, goal ?? null, weight_kg ?? null, notes ?? null, req.params.id, req.trainerId]
  );
  if (!rows[0]) return res.status(404).json({ error: "Client not found" });
  res.json(rows[0]);
}));

app.delete("/clients/:id", requireAuth, wrap(async (req, res) => {
  const r = await db.query("DELETE FROM clients WHERE id=$1 AND trainer_id=$2", [req.params.id, req.trainerId]);
  if (!r.rowCount) return res.status(404).json({ error: "Client not found" });
  res.status(204).end();
}));

const sessionSchema = z.object({
  client_id: z.number().int(),
  starts_at: z.string().datetime({ offset: true }),
  duration_min: z.number().int().min(15).max(300).default(60),
  focus: z.string().optional().nullable(),
});

app.get("/sessions", requireAuth, wrap(async (req, res) => {
  const { rows } = await db.query(
    `SELECT s.*, c.name AS client_name FROM sessions s
     JOIN clients c ON c.id = s.client_id
     WHERE s.trainer_id = $1 AND s.starts_at >= now() - interval '1 day'
     ORDER BY s.starts_at`,
    [req.trainerId]
  );
  res.json(rows);
}));

app.post("/sessions", requireAuth, validate(sessionSchema), wrap(async (req, res) => {
  const { client_id, starts_at, duration_min, focus } = req.body;
  const owns = await db.query("SELECT 1 FROM clients WHERE id=$1 AND trainer_id=$2", [client_id, req.trainerId]);
  if (!owns.rowCount) return res.status(404).json({ error: "Client not found" });

  // Custom logic: no overlapping sessions for the same trainer
  const clash = await db.query(
    `SELECT 1 FROM sessions
     WHERE trainer_id = $1 AND status = 'scheduled'
       AND starts_at < ($2::timestamptz + make_interval(mins => $3))
       AND (starts_at + make_interval(mins => duration_min)) > $2::timestamptz`,
    [req.trainerId, starts_at, duration_min]
  );
  if (clash.rowCount) return res.status(409).json({ error: "You already have a session at that time" });

  const { rows } = await db.query(
    "INSERT INTO sessions (trainer_id, client_id, starts_at, duration_min, focus) VALUES ($1,$2,$3,$4,$5) RETURNING *",
    [req.trainerId, client_id, starts_at, duration_min, focus ?? null]
  );
  res.status(201).json(rows[0]);
}));

const statusSchema = z.object({ status: z.enum(["scheduled", "done", "cancelled"]) });

app.patch("/sessions/:id", requireAuth, validate(statusSchema), wrap(async (req, res) => {
  const { rows } = await db.query(
    "UPDATE sessions SET status=$1 WHERE id=$2 AND trainer_id=$3 RETURNING *",
    [req.body.status, req.params.id, req.trainerId]
  );
  if (!rows[0]) return res.status(404).json({ error: "Session not found" });
  res.json(rows[0]);
}));

app.delete("/sessions/:id", requireAuth, wrap(async (req, res) => {
  const r = await db.query("DELETE FROM sessions WHERE id=$1 AND trainer_id=$2", [req.params.id, req.trainerId]);
  if (!r.rowCount) return res.status(404).json({ error: "Session not found" });
  res.status(204).end();
}));

// ---- Client login (trainer sets it up) ----
const accessSchema = z.object({ email: z.string().email(), password: z.string().min(6) });

app.put("/clients/:id/access", requireAuth, validate(accessSchema), wrap(async (req, res) => {
  const { email, password } = req.body;
  const owns = await db.query("SELECT 1 FROM clients WHERE id=$1 AND trainer_id=$2", [req.params.id, req.trainerId]);
  if (!owns.rowCount) return res.status(404).json({ error: "Client not found" });
  const taken = await db.query("SELECT 1 FROM trainers WHERE email = lower($1)", [email]);
  if (taken.rowCount) return res.status(409).json({ error: "That email belongs to a trainer account" });
  const hash = await bcrypt.hash(password, 10);
  try {
    await db.query("UPDATE clients SET email = lower($1), password_hash = $2 WHERE id = $3", [email, hash, req.params.id]);
  } catch (e) {
    if (e.code === "23505") return res.status(409).json({ error: "Email already used by another client" });
    throw e;
  }
  res.json({ email: email.toLowerCase() });
}));

// ---- Plans (trainer side) ----
const planSchema = z.object({
  type: z.enum(["workout", "diet"]),
  title: z.string().min(1),
  content: z.string().min(1),
});

app.get("/clients/:id/plans", requireAuth, wrap(async (req, res) => {
  const { rows } = await db.query(
    "SELECT * FROM plans WHERE client_id=$1 AND trainer_id=$2 ORDER BY type, created_at DESC",
    [req.params.id, req.trainerId]
  );
  res.json(rows);
}));

app.post("/clients/:id/plans", requireAuth, validate(planSchema), wrap(async (req, res) => {
  const owns = await db.query("SELECT 1 FROM clients WHERE id=$1 AND trainer_id=$2", [req.params.id, req.trainerId]);
  if (!owns.rowCount) return res.status(404).json({ error: "Client not found" });
  const { type, title, content } = req.body;
  const { rows } = await db.query(
    "INSERT INTO plans (trainer_id, client_id, type, title, content) VALUES ($1,$2,$3,$4,$5) RETURNING *",
    [req.trainerId, req.params.id, type, title, content]
  );
  res.status(201).json(rows[0]);
}));

app.put("/plans/:id", requireAuth, validate(planSchema), wrap(async (req, res) => {
  const { type, title, content } = req.body;
  const { rows } = await db.query(
    "UPDATE plans SET type=$1, title=$2, content=$3, updated_at=now() WHERE id=$4 AND trainer_id=$5 RETURNING *",
    [type, title, content, req.params.id, req.trainerId]
  );
  if (!rows[0]) return res.status(404).json({ error: "Plan not found" });
  res.json(rows[0]);
}));

app.delete("/plans/:id", requireAuth, wrap(async (req, res) => {
  const r = await db.query("DELETE FROM plans WHERE id=$1 AND trainer_id=$2", [req.params.id, req.trainerId]);
  if (!r.rowCount) return res.status(404).json({ error: "Plan not found" });
  res.status(204).end();
}));

// ---- Structured weekly workout plan ----
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
// Monday = 0 ... Sunday = 6, from a YYYY-MM-DD string (no time zone surprises)
const weekdayOf = (ymd) => {
  const d = new Date(`${ymd}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== ymd ? null : (d.getUTCDay() + 6) % 7;
};
const todayYmd = () => new Date().toISOString().slice(0, 10);

const exerciseSchema = z.object({
  id: z.number().int().optional(),
  name: z.string().trim().min(1).max(80),
  muscle: z.string().trim().min(1).max(40),
  equipment: z.string().trim().max(40).default(""),
  demo_url: z.string().trim().max(300).refine((v) => v === "" || /^https:\/\/[^\s<>"']+$/i.test(v), "Demo link must start with https://").default(""),
  sets: z.number().int().min(1).max(20),
  reps: z.string().trim().min(1).max(20),
});
const daySchema = z.object({
  title: z.string().trim().max(60).default(""),
  is_rest: z.boolean().default(false),
  exercises: z.array(exerciseSchema).max(30).default([]),
});

// Whole week for one client; "done" and "logged" are only filled for the weekday that matches `date`.
async function loadWorkout(clientId, date) {
  const days = await db.query("SELECT id, weekday, title, is_rest FROM workout_days WHERE client_id=$1 ORDER BY weekday", [clientId]);
  const ex = await db.query(
    `SELECT e.id, e.day_id, e.name, e.muscle, e.equipment, e.demo_url, e.sets, e.reps,
            EXISTS (SELECT 1 FROM exercise_done d WHERE d.exercise_id = e.id AND d.done_on = $2) AS done
     FROM workout_exercises e JOIN workout_days w ON w.id = e.day_id
     WHERE w.client_id = $1 ORDER BY e.position, e.id`,
    [clientId, date]
  );
  const sets = (await db.query(
    "SELECT exercise_name, to_char(done_on,'YYYY-MM-DD') AS d, set_no, weight_kg::float AS weight_kg, reps FROM set_logs WHERE client_id=$1 AND done_on <= $2 ORDER BY set_no",
    [clientId, date]
  )).rows;
  const notes = (await db.query(
    `SELECT DISTINCT ON (exercise_name) exercise_name, sender, body, created_at FROM exercise_notes
     WHERE client_id=$1 ORDER BY exercise_name, created_at DESC`,
    [clientId]
  )).rows;
  // Most recent earlier session per exercise, so the member can see "last time".
  const lastDay = {};
  for (const r of sets) if (r.d < date && (!lastDay[r.exercise_name] || r.d > lastDay[r.exercise_name])) lastDay[r.exercise_name] = r.d;
  const today = weekdayOf(date);
  return {
    date,
    today_weekday: today,
    days: days.rows.map((d) => ({
      weekday: d.weekday,
      title: d.title,
      is_rest: d.is_rest,
      exercises: ex.rows
        .filter((e) => e.day_id === d.id)
        .map(({ day_id, done, ...e }) => {
          const mine = sets.filter((r) => r.exercise_name === e.name);
          const note = notes.find((n) => n.exercise_name === e.name);
          return {
            ...e,
            done: d.weekday === today && done,
            logged: d.weekday === today ? mine.filter((r) => r.d === date).map((r) => ({ set_no: r.set_no, weight_kg: r.weight_kg, reps: r.reps })) : [],
            last: lastDay[e.name] ? { date: lastDay[e.name], sets: mine.filter((r) => r.d === lastDay[e.name]).map((r) => ({ set_no: r.set_no, weight_kg: r.weight_kg, reps: r.reps })) } : null,
            note: note ? { sender: note.sender, body: note.body, created_at: note.created_at } : null,
          };
        }),
    })),
  };
}

const dateParam = (req) => {
  const q = typeof req.query.date === "string" ? req.query.date : todayYmd();
  return DATE_RE.test(q) && weekdayOf(q) !== null ? q : null;
};

app.get("/clients/:id/workout", requireAuth, wrap(async (req, res) => {
  const date = dateParam(req);
  if (!date) return res.status(400).json({ error: "date must be YYYY-MM-DD" });
  const owns = await db.query("SELECT 1 FROM clients WHERE id=$1 AND trainer_id=$2", [req.params.id, req.trainerId]);
  if (!owns.rowCount) return res.status(404).json({ error: "Client not found" });
  res.json(await loadWorkout(req.params.id, date));
}));

app.put("/clients/:id/workout/:weekday", requireAuth, validate(daySchema), wrap(async (req, res) => {
  const weekday = Number(req.params.weekday);
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) return res.status(400).json({ error: "weekday must be 0-6" });
  const owns = await db.query("SELECT 1 FROM clients WHERE id=$1 AND trainer_id=$2", [req.params.id, req.trainerId]);
  if (!owns.rowCount) return res.status(404).json({ error: "Client not found" });
  const { title, is_rest } = req.body;
  const exercises = is_rest ? [] : req.body.exercises;

  const conn = await db.pool.connect();
  try {
    await conn.query("BEGIN");
    const d = await conn.query(
      `INSERT INTO workout_days (trainer_id, client_id, weekday, title, is_rest) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (client_id, weekday) DO UPDATE SET title = EXCLUDED.title, is_rest = EXCLUDED.is_rest
       RETURNING id`,
      [req.trainerId, req.params.id, weekday, title, is_rest]
    );
    const dayId = d.rows[0].id;
    // Keep ticks for exercises that stay: update by id, insert new ones, remove the rest.
    const existing = (await conn.query("SELECT id FROM workout_exercises WHERE day_id=$1", [dayId])).rows.map((r) => r.id);
    const keep = new Set();
    for (let i = 0; i < exercises.length; i++) {
      const e = exercises[i];
      if (e.id && existing.includes(e.id)) {
        keep.add(e.id);
        await conn.query(
          "UPDATE workout_exercises SET position=$1, name=$2, muscle=$3, equipment=$4, sets=$5, reps=$6, demo_url=$7 WHERE id=$8",
          [i, e.name, e.muscle, e.equipment, e.sets, e.reps, e.demo_url, e.id]
        );
      } else {
        await conn.query(
          "INSERT INTO workout_exercises (day_id, position, name, muscle, equipment, sets, reps, demo_url) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)",
          [dayId, i, e.name, e.muscle, e.equipment, e.sets, e.reps, e.demo_url]
        );
      }
    }
    const drop = existing.filter((id) => !keep.has(id));
    if (drop.length) await conn.query("DELETE FROM workout_exercises WHERE id = ANY($1::int[])", [drop]);
    await conn.query("COMMIT");
  } catch (e) {
    await conn.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    conn.release();
  }
  res.json(await loadWorkout(req.params.id, todayYmd()));
}));

app.delete("/clients/:id/workout/:weekday", requireAuth, wrap(async (req, res) => {
  const weekday = Number(req.params.weekday);
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) return res.status(400).json({ error: "weekday must be 0-6" });
  const r = await db.query("DELETE FROM workout_days WHERE client_id=$1 AND trainer_id=$2 AND weekday=$3", [req.params.id, req.trainerId, weekday]);
  if (!r.rowCount) return res.status(404).json({ error: "Nothing to delete" });
  res.status(204).end();
}));

// ---- Member (client) side: read-only view of their own data ----
app.get("/me", requireClient, wrap(async (req, res) => {
  const { rows } = await db.query(
    `SELECT c.id, c.name, c.goal, c.weight_kg, t.name AS trainer_name, t.gym_name, t.logo
     FROM clients c JOIN trainers t ON t.id = c.trainer_id WHERE c.id = $1`,
    [req.clientId]
  );
  res.json(rows[0]);
}));

app.get("/me/plans", requireClient, wrap(async (req, res) => {
  const type = req.query.type;
  const params = [req.clientId];
  let sql = "SELECT id, type, title, content, updated_at FROM plans WHERE client_id = $1";
  if (type === "workout" || type === "diet") {
    sql += " AND type = $2";
    params.push(type);
  }
  const { rows } = await db.query(sql + " ORDER BY created_at DESC", params);
  res.json(rows);
}));

app.get("/me/workout", requireClient, wrap(async (req, res) => {
  const date = dateParam(req);
  if (!date) return res.status(400).json({ error: "date must be YYYY-MM-DD" });
  res.json(await loadWorkout(req.clientId, date));
}));

const doneSchema = z.object({
  date: z.string().regex(DATE_RE),
  exercise_ids: z.array(z.number().int()).min(1).max(60),
  done: z.boolean(),
});
app.post("/me/workout/done", requireClient, validate(doneSchema), wrap(async (req, res) => {
  const { date, exercise_ids, done } = req.body;
  if (weekdayOf(date) === null) return res.status(400).json({ error: "Invalid date" });
  // Only this member's exercises, and only for the weekday they belong to
  const { rows } = await db.query(
    `SELECT e.id FROM workout_exercises e JOIN workout_days w ON w.id = e.day_id
     WHERE w.client_id = $1 AND w.weekday = $2 AND e.id = ANY($3::int[])`,
    [req.clientId, weekdayOf(date), exercise_ids]
  );
  const ids = rows.map((r) => r.id);
  if (ids.length !== new Set(exercise_ids).size) return res.status(404).json({ error: "Exercise not found for that day" });
  if (done) {
    await db.query(
      "INSERT INTO exercise_done (exercise_id, client_id, done_on) SELECT x, $2, $3 FROM unnest($1::int[]) AS x ON CONFLICT DO NOTHING",
      [ids, req.clientId, date]
    );
  } else {
    await db.query("DELETE FROM exercise_done WHERE client_id=$1 AND done_on=$2 AND exercise_id = ANY($3::int[])", [req.clientId, date, ids]);
  }
  res.json(await loadWorkout(req.clientId, date));
}));

// ---- Set logging, progress, notes (member) ----
const logSchema = z.object({
  date: z.string().regex(DATE_RE),
  exercise_id: z.number().int(),
  sets: z.array(z.object({ weight_kg: z.number().min(0).max(1000), reps: z.number().int().min(0).max(1000) })).max(20),
});
app.post("/me/workout/log", requireClient, validate(logSchema), wrap(async (req, res) => {
  const { date, exercise_id, sets } = req.body;
  const wd = weekdayOf(date);
  if (wd === null) return res.status(400).json({ error: "Invalid date" });
  const { rows } = await db.query(
    `SELECT e.id, e.name FROM workout_exercises e JOIN workout_days w ON w.id = e.day_id
     WHERE w.client_id = $1 AND w.weekday = $2 AND e.id = $3`,
    [req.clientId, wd, exercise_id]
  );
  if (!rows[0]) return res.status(404).json({ error: "Exercise not found for that day" });
  const name = rows[0].name;
  const conn = await db.pool.connect();
  try {
    await conn.query("BEGIN");
    await conn.query("DELETE FROM set_logs WHERE client_id=$1 AND exercise_name=$2 AND done_on=$3", [req.clientId, name, date]);
    for (let i = 0; i < sets.length; i++) {
      await conn.query("INSERT INTO set_logs (client_id, exercise_name, done_on, set_no, weight_kg, reps) VALUES ($1,$2,$3,$4,$5,$6)", [req.clientId, name, date, i + 1, sets[i].weight_kg, sets[i].reps]);
    }
    // Logging at least one set counts as doing the exercise
    if (sets.length) await conn.query("INSERT INTO exercise_done (exercise_id, client_id, done_on) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING", [exercise_id, req.clientId, date]);
    await conn.query("COMMIT");
  } catch (e) {
    await conn.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    conn.release();
  }
  res.json(await loadWorkout(req.clientId, date));
}));

async function progressFor(clientId, exercise) {
  if (!exercise) {
    const { rows } = await db.query(
      `SELECT exercise_name AS exercise, count(DISTINCT done_on)::int AS sessions, to_char(max(done_on),'YYYY-MM-DD') AS last_date
       FROM set_logs WHERE client_id=$1 GROUP BY exercise_name ORDER BY max(done_on) DESC, exercise_name`,
      [clientId]
    );
    return { exercises: rows };
  }
  const { rows } = await db.query(
    `SELECT to_char(done_on,'YYYY-MM-DD') AS date, max(weight_kg)::float AS top_weight,
            (array_agg(reps ORDER BY weight_kg DESC, reps DESC))[1] AS top_reps,
            sum(weight_kg * reps)::float AS volume, count(*)::int AS sets
     FROM set_logs WHERE client_id=$1 AND exercise_name=$2 GROUP BY done_on ORDER BY done_on DESC LIMIT 30`,
    [clientId, exercise]
  );
  return { exercise, points: rows.reverse() };
}
const exQuery = (req) => (typeof req.query.exercise === "string" && req.query.exercise.length <= 80 ? req.query.exercise : "");
app.get("/me/progress", requireClient, wrap(async (req, res) => res.json(await progressFor(req.clientId, exQuery(req)))));

const ownsClient = async (req, res) => {
  const r = await db.query("SELECT 1 FROM clients WHERE id=$1 AND trainer_id=$2", [req.params.id, req.trainerId]);
  if (!r.rowCount) {
    res.status(404).json({ error: "Client not found" });
    return false;
  }
  return true;
};
app.get("/clients/:id/progress", requireAuth, wrap(async (req, res) => {
  if (!(await ownsClient(req, res))) return;
  res.json(await progressFor(req.params.id, exQuery(req)));
}));

const noteSchema = z.object({ exercise: z.string().trim().min(1).max(80), body: z.string().trim().min(1).max(500) });
const notesFor = async (clientId, exercise) =>
  (await db.query(
    "SELECT id, sender, body, created_at FROM (SELECT * FROM exercise_notes WHERE client_id=$1 AND exercise_name=$2 ORDER BY created_at DESC, id DESC LIMIT 50) t ORDER BY created_at, id",
    [clientId, exercise]
  )).rows;
app.get("/me/notes", requireClient, wrap(async (req, res) => res.json(await notesFor(req.clientId, exQuery(req)))));
app.post("/me/notes", requireClient, validate(noteSchema), wrap(async (req, res) => {
  await db.query("INSERT INTO exercise_notes (client_id, exercise_name, sender, body) VALUES ($1,$2,'client',$3)", [req.clientId, req.body.exercise, req.body.body]);
  res.status(201).json(await notesFor(req.clientId, req.body.exercise));
}));
app.get("/clients/:id/notes", requireAuth, wrap(async (req, res) => {
  if (!(await ownsClient(req, res))) return;
  res.json(await notesFor(req.params.id, exQuery(req)));
}));
app.post("/clients/:id/notes", requireAuth, validate(noteSchema), wrap(async (req, res) => {
  if (!(await ownsClient(req, res))) return;
  await db.query("INSERT INTO exercise_notes (client_id, exercise_name, sender, body) VALUES ($1,$2,'trainer',$3)", [req.params.id, req.body.exercise, req.body.body]);
  res.status(201).json(await notesFor(req.params.id, req.body.exercise));
}));

// ---- Trainer dashboard: who is training, who needs a nudge ----
app.get("/dashboard", requireAuth, wrap(async (req, res) => {
  const from = String(req.query.from ?? ""), to = String(req.query.to ?? "");
  if (!DATE_RE.test(from) || !DATE_RE.test(to) || weekdayOf(from) === null || weekdayOf(to) === null) return res.status(400).json({ error: "from and to must be YYYY-MM-DD" });
  const { rows } = await db.query(
    `SELECT c.id, c.name, (c.password_hash IS NOT NULL) AS has_login,
       (SELECT count(*)::int FROM workout_days w WHERE w.client_id = c.id AND NOT w.is_rest) AS planned_days,
       (SELECT to_char(max(d.done_on),'YYYY-MM-DD') FROM exercise_done d WHERE d.client_id = c.id) AS last_workout,
       (SELECT count(DISTINCT d.done_on)::int FROM exercise_done d WHERE d.client_id = c.id AND d.done_on BETWEEN $2 AND $3) AS days_this_week,
       (SELECT count(*)::int FROM exercise_notes n WHERE n.client_id = c.id AND n.sender = 'client' AND n.created_at > now() - interval '7 days') AS recent_notes
     FROM clients c WHERE c.trainer_id = $1 ORDER BY c.name`,
    [req.trainerId, from, to]
  );
  res.json(rows);
}));

// ---- Gym branding ----
app.get("/brand", requireAuth, wrap(async (req, res) => {
  const { rows } = await db.query("SELECT gym_name, logo FROM trainers WHERE id=$1", [req.trainerId]);
  res.json(rows[0] ?? { gym_name: null, logo: null });
}));
const brandSchema = z.object({
  gym_name: z.string().trim().max(60).default(""),
  logo: z.string().max(300000).regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/).nullable().default(null),
});
app.put("/brand", requireAuth, validate(brandSchema), wrap(async (req, res) => {
  const { gym_name, logo } = req.body;
  await db.query("UPDATE trainers SET gym_name=$1, logo=$2 WHERE id=$3", [gym_name || null, logo, req.trainerId]);
  res.json({ gym_name: gym_name || null, logo });
}));

app.get("/me/sessions", requireClient, wrap(async (req, res) => {
  const { rows } = await db.query(
    `SELECT id, starts_at, duration_min, focus, status FROM sessions
     WHERE client_id = $1 AND starts_at >= now() - interval '1 day' AND status <> 'cancelled'
     ORDER BY starts_at`,
    [req.clientId]
  );
  res.json(rows);
}));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

const port = process.env.PORT || 3000;
if (require.main === module) app.listen(port, () => console.log(`API on :${port}`));
module.exports = app;
