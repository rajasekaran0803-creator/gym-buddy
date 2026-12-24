# Gym Buddy

A gym trainer app for managing clients, scheduling sessions, and giving each client a workout and diet plan they can read in their own login.

- `backend/`: Node.js + Express + PostgreSQL API (JWT login)
- `mobile/`: React Native app built with Expo and Expo Router (iOS + Android)

## 1. Run the backend

You need Node.js 20+ and PostgreSQL. Easiest Postgres with Docker:

```bash
docker run --name gym-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=gym -p 5432:5432 -d postgres:16
```

Then:

```bash
cd backend
npm install
cp .env.example .env        # edit JWT_SECRET to a long random string
npm run migrate             # creates the tables
npm run dev                 # API on http://localhost:3000
```

Check it: open http://localhost:3000/health

## 2. Run the mobile app

```bash
cd mobile
npm install
cp .env.example .env        # set EXPO_PUBLIC_API_URL to http://<your computer's local IP>:3000
npx expo start
```

Scan the QR code with Expo Go (your phone and computer must be on the same Wi-Fi).
Use your computer's local IP, not `localhost`, because the phone is a separate device.
Find it with `ipconfig` (Windows) or `ifconfig` / System Settings (Mac).

Restart `npx expo start` after changing `.env`.

## How the two logins work

- **Trainer:** taps "New trainer? Create an account", then adds clients, schedules sessions and writes plans.
- **Client (member):** the trainer opens the client's page, scrolls to "Client login", and enters an email and password.
  The client signs in on the same login screen and sees three tabs: Workout, Diet and Sessions (read-only).
- Trainers and clients can't use each other's screens or data. A client only ever sees their own plans.

## Many trainers, one app

Anyone can sign up as a trainer. Every trainer has their own private set of clients, sessions and plans.
The server checks ownership on every request, so one trainer can never read, change or delete another trainer's data.
Two trainers can book the same time slot, because overlap checks apply per trainer. An email address can only
belong to one account (trainer or member), and the login endpoints are rate-limited to slow down password guessing.

## API summary

| Method | Path | What |
|---|---|---|
| POST | /auth/register | Create trainer account. Returns `{ token, role, trainer }` |
| POST | /auth/login | Trainer or client login. Returns `{ token, role, user }` |
| GET/POST | /clients | List (with next session) / create |
| GET/PUT/DELETE | /clients/:id | Client + session history / update / delete |
| GET/POST | /sessions | Upcoming sessions / schedule (rejects overlaps) |
| PATCH/DELETE | /sessions/:id | Set status (scheduled, done, cancelled) / delete |
| PUT | /clients/:id/access | Trainer sets a client's login email and password |
| GET/POST | /clients/:id/plans | Trainer lists / adds plans (`type` is `workout` or `diet`) |
| PUT/DELETE | /plans/:id | Trainer edits / deletes a plan |
| GET | /me, /me/plans?type=diet, /me/sessions | Client (member) reads their own profile, plans and sessions |

All routes except `/auth/*` and `/health` need `Authorization: Bearer <token>`.
Trainer routes reject client tokens and `/me/*` routes reject trainer tokens.
After updating the backend, run `npm install` (a new package was added) and `npm run migrate`: it adds the new columns and the plans table safely.

## Weekly workout plans and programs

Trainers build each client's week day by day (exercise library or their own exercises, sets and reps, rest days),
or start from the ready-made **Weight loss** or **Muscle building** program and edit it. Members see the week,
exercises grouped by muscle, and tick them off on the day itself. The trainer sees how many were done today.
Extra API routes: `GET/PUT/DELETE /clients/:id/workout[/:weekday]`, `GET /me/workout`, `POST /me/workout/done`.
After updating, run `npm run migrate` once in `backend` (it only adds new tables).

## More features (phase 1)

- **Log sets:** members open an exercise, enter kg and reps per set, tap the tick. The tick starts a rest timer (45/60/90/120 s) and the exercise counts as done. "Last time" values are pre-filled.
- **Workout timer:** members start it on the day; it survives a page reload.
- **Progress:** a chart per exercise (top weight, total volume, best reps) for the member and for the trainer on the client page.
- **Notes:** trainer and member can write to each other on any exercise (for example "go lighter this week"). The latest note shows on the exercise.
- **Overview tab (trainer):** who trained this week, who needs a follow-up, new client notes.
- **My gym tab (trainer):** gym name and logo, shown at the top of the trainer's and clients' apps.
- New in this version: run `npm run migrate` in `backend`, and `npm install` in `mobile` (adds expo-image-picker and expo-image-manipulator).

## Put it online (free): website + phone-installable app

The web version is a PWA, so it works in any browser and can be installed on a phone's home screen.
You need three free accounts: GitHub, Render (API) and Neon (database).

1. **Database.** Create a project on neon.com and copy the connection string (it starts with `postgresql://`).
2. **API on Render.** Push this folder to a GitHub repository (the repo name becomes part of your website address).
   In Render choose New, Blueprint, pick the repository. It reads `render.yaml`; paste the Neon string as `DATABASE_URL`.
   When it finishes, open `https://<your-service>.onrender.com/health` to check it. Copy that address.
   Optional hardening: add an environment variable `CORS_ORIGIN` = `https://<your-github-name>.github.io` so only your website can call the API from a browser.
3. **Website on GitHub Pages.** In the repository go to Settings, Pages, and set Source to **GitHub Actions**.
   Then Settings, Secrets and variables, Actions, Variables, New repository variable:
   name `API_URL`, value your Render address (must start with `https://`).
   Push to `main` (or run the workflow "Deploy web app to GitHub Pages" from the Actions tab).
   The site appears at `https://<your-github-name>.github.io/<repository-name>/`.
4. **Install on a phone.**
   Android (Chrome): menu, Install app.
   iPhone (Safari only): Share button, Add to Home Screen.

Notes: the free Render service sleeps when idle, so the first request after a while takes about a minute.
If you change `API_URL`, run the workflow again. Everything in the web app calls your API over HTTPS, so the API must be on HTTPS too.

## Deploy later (Render, manual steps)

1. Create a Postgres database (Render, Neon or Supabase) and copy its connection string.
2. Push this repo to GitHub. On Render, create a Web Service with root directory `backend`,
   build command `npm install`, start command `npm start`.
3. Environment variables: `DATABASE_URL`, `DATABASE_SSL=true`, `JWT_SECRET`.
4. Run `npm run migrate` once (Render shell, or locally with the production `DATABASE_URL`).
5. Set `EXPO_PUBLIC_API_URL` in the app to your `https://...onrender.com` URL.
   Note: Render's free tier sleeps when idle, so the first request can be slow.

## Ideas for next steps

Structured workout plans (sets, reps, rest timers), meal photos, progress tracking (weight over time chart), client notes per session,
push notifications for upcoming sessions, a proper date/time picker, Prisma or Drizzle instead of raw SQL.

## Member workout screen: body map, Start screen and How-to sheet

- The member's workout page shows a front and back body map with the muscles of the day in red, and a Start screen with a bigger map and a Start workout button.
- Every exercise has a **How to do it** button. It opens a sheet with written steps for the 77 built-in exercises (from free-exercise-db, public domain data). A trainer's own GIF or photo link (set in the plan editor) shows at the top of the sheet.
- Start and finish photos are **not** included. The photos of the free-exercise-db project have unclear copyright, so do not use them in a public product. If you have photos you may use, put them in a folder like `<id>/0.jpg` and `<id>/1.jpg` (ids are in `mobile/src/lib/howto.ts`), host the folder, and set the GitHub variable `EXERCISE_IMAGES_URL` to its address. The sheet then flips between START and FINISH.

## Programs and exercise library

Seven ready-made weekly programs: Muscle building, Weight loss, Beginner full body, Upper / Lower, 5-day body part split, Home (no equipment) and Strength 5x5. They live in `mobile/src/lib/programs.ts`. The library has 83 exercises (`exercises.ts`), each with written steps in `howto.ts`.

## Share on WhatsApp

On a client's page the trainer can save the client's WhatsApp number (with the country code, like +971 50 123 4567) and share today's workout, the weekly plan, the diet plan, the next session reminder, a progress summary or an app invite. The app opens WhatsApp with the message ready and the trainer taps Send. Nothing is sent automatically, and passwords are never included. The workflow sets `EXPO_PUBLIC_APP_URL` so the messages carry the right app link.
