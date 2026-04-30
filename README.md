# Peer Evaluation App

A small Next.js app for collecting confidential peer-evaluation responses for a
class group project. Students pick their group, pick their name, and rate each
of their teammates with thumbs up or thumbs down on each of four assignments,
with a required short explanation for any thumbs down. The TA / instructor
signs into a dashboard to see who has submitted and download an Excel of all
ratings.

## Stack

- Next.js 14 (App Router) on Vercel
- Vercel Postgres for storage
- Tailwind CSS for styling
- SheetJS (`xlsx`) for the Excel export

## Routes

- `/` Student form
- `/admin/login` Admin sign in (password)
- `/admin` Admin dashboard (submission status + Excel download)

## Editing rosters

Rosters and assignment labels live in `lib/data.ts`. To change either, edit
that file and redeploy.

## Local development

```bash
cp .env.example .env.local
# fill in POSTGRES_URL (from Vercel Postgres "local" tab),
# ADMIN_PASSWORD, ADMIN_SESSION_SECRET
npm install
npm run dev
```

After the dev server is running, visit `http://localhost:3000/admin/login`,
sign in, and POST `/api/init-db` once to create the tables. (You can do this
from the browser console: `fetch('/api/init-db',{method:'POST'}).then(r=>r.json())`.)

## Deployment

See `DEPLOY.md`.
