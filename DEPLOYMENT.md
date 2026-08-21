# Deployment — WexaGraph on Vercel

This app is a standard Next.js 14 project, so Vercel detects the build automatically. The **only** production configuration required is three environment variables that point at your CognoDB instance. **Credentials are never committed and never exposed to the browser.**

> Prerequisites: a GitHub repo for this project, a Vercel account, and a running CognoDB `c0` instance (see `COGNODB_SETUP.md`).

---

## 1. Commit & push to GitHub (no secrets)

`.env` is already gitignored (see `.gitignore`). Confirm before pushing:

```bash
git status --porcelain | grep -E '\.env$' && echo "STOP: .env would be committed" || echo "OK: no .env staged"
```

If you have not created the repo yet:

```bash
git init
git add .
git commit -m "WexaGraph: Next.js + CognoDB developer/project recommendation graph"
# On GitHub: create a NEW repo (do NOT add a README/.gitignore there), then:
git remote add origin https://github.com/<you>/<repo>.git
git branch -M main
git push -u origin main
```

---

## 2. Import the project in Vercel

**Option A — Dashboard (easiest):**
1. Go to <https://vercel.com/new>.
2. Import the GitHub repo.
3. Framework preset = **Next.js** (auto-detected). Build command `next build`, output directory `.next` (both auto).
4. **Do not** deploy yet — set env vars first (next step).

**Option B — CLI:**
```bash
vercel login            # browser OAuth, one-time
vercel link             # links cwd to a Vercel project (creates one if needed)
```

---

## 3. Set the CognoDB environment variables

Set all three as **Production** (and Preview if you want preview deploys to work too). Use the exact values from your CognoDB instance.

**Dashboard:** Project → Settings → Environment Variables, add:

| Name                 | Value                                            | Environments |
|----------------------|--------------------------------------------------|--------------|
| `COGNODB_URI`        | `bolt+s://db-xxxx.databases.cognodb.cloud`       | Production   |
| `COGNODB_USERNAME`   | `cognodb`                                        | Production   |
| `COGNODB_PASSWORD`   | `<the password shown once on CognoDB>`            | Production   |

**CLI:**
```bash
vercel env add COGNODB_URI production
vercel env add COGNODB_USERNAME production
vercel env add COGNODB_PASSWORD production
```
Each command prompts for the value — paste it (input is hidden). Mark `COGNODB_PASSWORD` as **Sensitive** in the dashboard for extra safety.

> Vercel encrypts these at rest and injects them only into the **server** runtime. They are not part of the client bundle (the app uses `lib/client.ts` to call its own API; the driver is server-side only).

---

## 4. Deploy

**Dashboard:** click **Deploy**.

**CLI:**
```bash
vercel --prod
```

Vercel runs `npm install` then `npm run build` (which includes TypeScript type-checking and ESLint). If the build passes locally (it does — see CI step below), it will pass here.

---

## 5. Verify the live deployment

After the deploy finishes, open:

```
https://<your-app>.vercel.app/api/health
```

Expected (DB reachable):
```json
{ "status": "ok", "database": "connected", "timestamp": "..." }
```

Then browse the dashboard — the status badge should read **"Database connected"**. If it reads "Database not configured", the env vars were not set for the Production environment; re-check step 3.

---

## 6. Local production parity check (run before deploying)

```bash
npm run build     # must exit 0 (type-check + lint + compile)
npm run start     # serves the build at http://localhost:3000
# open /api/health — should show "connected"
```

---

## 7. Notes & gotchas

- **Node version:** Vercel defaults are fine; if you hit issues, set **Node.js Version = 20.x** in Project → Settings → General.
- **Cold start:** the first `/api/health` or query after a quiet period may take a few seconds while CognoDB (free `c0`) wakes — this is expected and handled by the UI's loading states.
- **Never** put `COGNODB_*` values in source code, `next.config.mjs`, or client components. They belong only in Vercel env vars / your local `.env`.
- The `scripts/` folder (seed, Playwright tests, screenshots) is safe to deploy but unused at runtime; it does not affect the build.
