# BunkOS VPD — Deployment & Environment Variable Inventory

**Security Notice:** Zero secret values are inspected, stored, or printed in this document. Variable **names** only.
**Hardcoded Project References Check — VERIFIED:** Neither `qjfpwurfbanidryqaubw` nor `dfckuvttlrodlvsefvqt` appears anywhere in repository source code, SQL files, or `render.yaml`.

---

## 1. Backend Environment Variables (FastAPI on Render)

Service declared in [render.yaml](../../render.yaml): `bunkos-api` (`runtime: python`, `rootDir: backend`, `buildCommand: pip install -r requirements.txt`, `startCommand: uvicorn main:app --host 0.0.0.0 --port $PORT`).

| Variable Name | Declared in `render.yaml`? | Code Reference | Required? | Update on Migration? | Notes |
|---|:-:|---|:-:|:-:|---|
| `SUPABASE_URL` | Yes (`sync: false`) | `backend/database.py:12` | **Yes** (crash on startup if missing) | **YES** → `https://dfckuvttlrodlvsefvqt.supabase.co` | Trailing slash stripped automatically |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes (`sync: false`) | `backend/database.py:13` | **CRITICAL Yes** (required to bypass RLS) | **YES** → destination service-role key | **Server-side only!** Never put in Vercel / `NEXT_PUBLIC_*` |
| `SUPABASE_ANON_KEY` | Yes (`sync: false`) | `backend/database.py:13` (fallback only) | Fallback only | **YES** → destination anon key (keep aligned) | Do NOT let backend rely on this fallback with RLS enabled |
| `JWT_SECRET` | **No** (not in `render.yaml`) | `backend/auth_utils.py:14` | **Strongly Recommended** | **Preserve existing value** (do NOT rotate blindly during migration!) | Falls back to dev string if unset — verify in Render dashboard! |
| `JWT_EXPIRE_SECONDS` | No | `backend/auth_utils.py:15` | Optional (default `86400`) | No | Access token TTL in seconds |
| `JWT_REFRESH_EXPIRE_SECONDS` | No | `backend/auth_utils.py:16` | Optional (default `604800`) | No | Refresh token TTL in seconds |
| `REDIS_URL` | **No** (not in `render.yaml`) | `backend/cache.py:10`, `backend/main.py:80` | Optional (fail-safe) | No (flush cache keys at cutover) | Caches `fuel_prices:*` (300s) and `insights:dashboard:control` (30s) |
| `PORT` | Render-managed | `render.yaml:7` | Platform-managed | No | Provided by Render |

---

## 2. Frontend Environment Variables (Next.js on Vercel)

No `vercel.json` exists in the repository (**VERIFIED**). Vercel deployment settings live in the external Vercel dashboard (**NOT VERIFIED**).

| Variable Name | Code Reference | Required? | Update on Migration? | Notes |
|---|---|:-:|:-:|---|
| `NEXT_PUBLIC_API_URL` | `src/lib/api/client.ts:4` | **Yes** | **No** (unless Render service URL changes) | Base URL for FastAPI backend |
| `NEXT_PUBLIC_SUPABASE_URL` | `src/lib/supabase.ts:3` | Unused at runtime (zero imports of `src/lib/supabase.ts`) | **YES** → `https://dfckuvttlrodlvsefvqt.supabase.co` | Update in Vercel Production & Preview to avoid stale references to `qjfpwurfbanidryqaubw` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `src/lib/supabase.ts:4` | Unused at runtime | **YES** → destination anon key | Public anon key only; never use service-role key here |

---

## 3. Configuration & Runtime Dependencies

- **Backend Python deps (`backend/requirements.txt`):**
  - `fastapi==0.115.0`, `uvicorn==0.30.6`, `supabase==2.7.4`, `python-dotenv==1.0.1`, `httpx==0.27.2`, `redis==5.2.1`
  - No `psycopg2` / `asyncpg` — all DB access goes through PostgREST HTTP/HTTPS.
- **Frontend Node deps (`package.json`):**
  - `next: 16.3.7`, `react: 19.2.8`, `@supabase/supabase-js: ^2.120.0` (currently unused)
- **Next.js Config (`next.config.ts`):** Empty default config (no image remote patterns, rewrites, or Supabase domains).
- **CORS (`backend/main.py:37-43`):** `allow_origins=["*"]`, `allow_credentials=True`, `allow_methods=["*"]`, `allow_headers=["*"]`. No Supabase origin dependency in CORS.
- **Local `.env*` files:** None found in the local repository directory (all `.env*` files are gitignored via `.gitignore:34`).
- **Health endpoint:** `GET /health` checks Redis connectivity only (`{"status": "ok", "redis": ...}`); it does **not** currently verify Supabase database connectivity! During cutover smoke testing, test `/auth/login` (or authenticated `GET` endpoints) rather than relying solely on `/health`.

---

## 4. Environments Requiring Update During Cutover

| Environment / Platform | Actions Required (Stage 4 Cutover Only) | Rollback Action |
|---|---|---|
| **Render (`bunkos-api` Production)** | Update `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY` to `dfckuvttlrodlvsefvqt`. Leave `JWT_SECRET` & `REDIS_URL` intact. Trigger redeploy. | Restore previous values pointing to `qjfpwurfbanidryqaubw` and redeploy. |
| **Render (Staging / Preview, if any)** | Check if separate services exist; update accordingly. | Same rollback procedure. |
| **Vercel (Production & Preview)** | Update `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (if configured) to `dfckuvttlrodlvsefvqt`. Keep `NEXT_PUBLIC_API_URL` unchanged. Redeploy only if `NEXT_PUBLIC_*` vars are set (they are baked at build time). | Revert env vars and redeploy. |
| **Developer Local `.env` / `.env.local`** | Update locally after production cutover is verified (never commit `.env*`). | Point back if needed. |
| **Redis (if enabled)** | Delete/expire `fuel_prices:*` and `insights:dashboard:control` after cutover. | Flush again on rollback. |
| **External Webhooks / Cron / Integrations** | **NOT VERIFIED** — confirm in Supabase dashboards (`qjfpwurfbanidryqaubw`) whether Database Webhooks, `pg_cron` jobs, or Edge Functions exist. | Recreate/re-enable on destination if any exist. |
