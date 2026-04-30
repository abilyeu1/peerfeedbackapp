# Deploy to Vercel

Follow these steps in order. Total time is about 15 minutes if you already have
GitHub and Vercel accounts; add 5 minutes if you need to sign up.

## 1. Push the code to GitHub

1. Create a new GitHub repo. It can be private. Do not initialize it with a
   README, license, or `.gitignore`; this folder already has those.
2. From this folder (`peer-eval-app/`), in a terminal:

   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

## 2. Import the project into Vercel

1. Go to https://vercel.com/new and pick "Import Git Repository".
2. Authorize GitHub if prompted, then select the repo you just pushed.
3. Framework should auto-detect as **Next.js**. Leave the defaults for build
   command and output directory.
4. Do not deploy yet; click into "Environment Variables" first (see step 4).
5. After env vars are set, click **Deploy**.

## 3. Provision Vercel Postgres

1. In the Vercel dashboard, open your new project.
2. Click the **Storage** tab.
3. Click **Create Database** and pick **Postgres**.
4. Name it (e.g. `peer-eval-db`) and choose a region near your students.
5. Vercel automatically attaches the database connection strings as project
   environment variables (`POSTGRES_URL`, etc.). You do not need to copy these
   manually.

## 4. Set the remaining environment variables

In **Project Settings -> Environment Variables**, add the following for the
**Production** environment:

| Name                   | Value                                                |
|------------------------|------------------------------------------------------|
| `ADMIN_PASSWORD`       | A strong password you choose. You will use this to sign in to `/admin`. |
| `ADMIN_SESSION_SECRET` | A random 32-character string. Generate with `openssl rand -hex 32` if you have it, otherwise any long random string works. |

The `POSTGRES_URL` variable was added automatically in step 3.

After saving, **redeploy** the project (Deployments tab -> three dots on the
latest -> Redeploy) so the new env vars take effect.

## 5. Initialize the database tables

1. Visit `https://<your-project>.vercel.app/admin/login` and sign in with the
   admin password you set.
2. Open the browser developer console (Cmd+Option+J on Mac, Ctrl+Shift+J on
   Windows) and run:

   ```js
   fetch('/api/init-db', { method: 'POST' }).then(r => r.json()).then(console.log)
   ```

3. You should see `{ ok: true }`. The tables are now created. Re-running this
   call is harmless.

## 6. Test it end to end

1. Open the production URL in an incognito window.
2. Walk through the form as one of the students from `lib/data.ts`. Submit.
3. Open `/admin` in a normal window. You should see the submission listed.
4. Click **Download Excel** to verify the export works.

## Updating the rosters

Edit `lib/data.ts`, commit, and push to GitHub. Vercel auto-deploys. Existing
submissions are preserved (rosters are in code, not in the database).

## Resetting submissions (e.g., between rounds)

In Vercel, open the Postgres database, click **Query**, and run:

```sql
DELETE FROM ratings;
DELETE FROM submissions;
```

This wipes all submissions but keeps the schema.

## Common issues

- **"Wrong password" loop**: double-check `ADMIN_PASSWORD` is set in the
  Production environment and that you redeployed after setting it.
- **`/api/init-db` returns 401**: you are not signed in as admin yet. Sign in
  first at `/admin/login`.
- **Database errors after deploy**: confirm the Storage tab shows the Postgres
  database is "Connected" to this project. If not, click Connect.
