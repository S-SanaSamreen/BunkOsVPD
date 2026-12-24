# BunkOS VPD — Render Staging Setup Guide

**Target Staging Service:** `bunkos-api-staging` (isolated Web Service — **do NOT modify or replace production `bunkos-api`**)
**Target Supabase Destination:** `https://dfckuvttlrodlvsefvqt.supabase.co`
**Original Production Supabase (DO NOT TOUCH):** `https://qjfpwurfbanidryqaubw.supabase.co`
**Status:** Prepared locally; **NOT deployed** and **NOT committed/pushed**.

---

## 1. Scoped Code Changes Prepared

| File | Change | Production Safety Impact |
|---|---|---|
| [backend/database.py](../../backend/database.py) | Fails fast (`RuntimeError`) if `SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY` is missing/blank. Removes silent fallback to `SUPABASE_ANON_KEY`. Keeps `SUPABASE_ANON_KEY` as a separate optional variable (`None` if unset) for explicit public-client use only. | **Verify before merging to production:** confirm `SUPABASE_SERVICE_ROLE_KEY` is explicitly set and non-empty in the existing production Render service. |
| [backend/main.py](../../backend/main.py) | Adds `_parse_cors_config()` reading `CORS_ORIGINS` (comma-separated, trimmed, trailing slashes stripped) and optional `CORS_ALLOW_CREDENTIALS` (default `false`). Forces `allow_credentials=False` whenever wildcard `*` is used (including when `CORS_ORIGINS` is unset). | **Safe for production:** frontend uses `Authorization: Bearer` headers (`0` occurrences of `credentials: "include"` in `src/`). When `CORS_ORIGINS` is unset, reachability is preserved with `allow_origins=["*"]`, `allow_credentials=False`. |
| [backend/.python-version](../../backend/.python-version) | Pins Python `3.12.8` inside `rootDir: backend`. | Compatible with `fastapi==0.115.0`, `uvicorn==0.30.6`, `supabase==2.7.4`, `httpx==0.27.2`, `redis==5.2.1`, and PEP 604 union syntax (`\| None`). |

### Files Intentionally Left Unchanged
- [render.yaml](../../render.yaml) — Untouched so the existing production Blueprint (`bunkos-api`) is never accidentally altered.
- [backend/requirements.txt](../../backend/requirements.txt) — **`postgrest` NOT blindly pinned.** `backend/routers/inventory.py:6` imports `from postgrest.exceptions import APIError`, currently satisfied transitively by `supabase==2.7.4`. Guessing a pin without running `pip` resolution against Python `3.12.8` risks build failure. After the first staging Render build succeeds, inspect `pip freeze | grep postgrest` in a build/shell check and pin that exact compatible version in a follow-up PR.

---

## 2. Exact Staging Render Service Configuration

Create `bunkos-api-staging` **manually** in the Render Dashboard (**New → Web Service**).
**Do NOT run Blueprint sync** on the existing `render.yaml` production service.

| Setting | Value |
|---|---|
| **Service Name** | `bunkos-api-staging` |
| **Service Type** | Web Service |
| **Runtime** | Python |
| **Root Directory** | `backend` |
| **Build Command** | `pip install -r requirements.txt` |
| **Start Command** | `uvicorn main:app --host 0.0.0.0 --port $PORT` |
| **Health Check Path** | `/health` |
| **Instance Disk** | None (stateless) |
| **Auto-Deploy** | Recommended: off during initial setup, or tied to a dedicated staging branch |

Reference YAML snippet (documentation only — do **not** overwrite `render.yaml`):

```yaml
services:
  - type: web
    name: bunkos-api-staging
    runtime: python
    rootDir: backend
    buildCommand: pip install -r requirements.txt
    startCommand: uvicorn main:app --host 0.0.0.0 --port $PORT
    healthCheckPath: /health
    envVars:
      - key: PYTHON_VERSION
        value: 3.12.8
      - key: SUPABASE_URL
        sync: false
      - key: SUPABASE_SERVICE_ROLE_KEY
        sync: false
      - key: SUPABASE_ANON_KEY
        sync: false
      - key: JWT_SECRET
        sync: false
      - key: CORS_ORIGINS
        sync: false
```

---

## 3. Exact Required Environment Variable Names (Staging)

Enter values **directly in the Render Dashboard**. Never commit or paste secret values.

| Variable Name | Required? | Purpose | Staging Guidance |
|---|:-:|---|---|
| `SUPABASE_URL` | **Required** (startup fails if missing/blank) | Destination Supabase URL | `https://dfckuvttlrodlvsefvqt.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | **Required** (startup fails if missing/blank) | Backend DB & RPC access (bypasses RLS) | Destination **service-role** key (server-side only!) |
| `JWT_SECRET` | **Strongly Recommended** | HS256 JWT signing secret (`auth_utils.py:14`) | Generate a **new unique** random secret for staging (do not reuse prod secret) |
| `CORS_ORIGINS` | **Required for Staging** | Comma-separated exact frontend origin allowlist | e.g. `https://<your-preview-frontend>.vercel.app,http://localhost:3000` (no trailing slashes) |
| `PYTHON_VERSION` | **Recommended** (mirrors `.python-version`) | Explicit Render build Python version | `3.12.8` |
| `SUPABASE_ANON_KEY` | Optional | Preserved only for explicit public-client use (never used for backend DB ops) | Destination anon key if desired; omit if unused |
| `CORS_ALLOW_CREDENTIALS` | Optional (default `false`) | Enable CORS credentials **only** for explicit non-wildcard origins | Leave unset / `false` (frontend uses Bearer tokens) |
| `JWT_EXPIRE_SECONDS` | Optional (default `86400`) | Access token TTL | Leave default |
| `JWT_REFRESH_EXPIRE_SECONDS` | Optional (default `604800`) | Refresh token TTL | Leave default |
| `REDIS_URL` | **Omit for Staging** | Optional fail-safe cache (`fuel_prices:*`, `insights:dashboard:control`) | Leave unset — confirmed optional; never share production Redis |

---

## 4. Required CORS Configuration & Production Preservation Plan

1. **Staging (`bunkos-api-staging`):** Set `CORS_ORIGINS` explicitly to the staging/preview frontend origin(s) plus `http://localhost:3000` if testing locally against staging.
   - Example format: `CORS_ORIGINS=https://<staging-app>.vercel.app,http://localhost:3000`
   - Leave `CORS_ALLOW_CREDENTIALS` unset (`false`).
   - Note: Even if `CORS_ORIGINS` contains `*`, `_parse_cors_config()` enforces `allow_credentials=False`.
2. **Production (`bunkos-api` — future hardening, do NOT change right now):**
   - First inspect the Vercel Dashboard to list **every** exact production origin (custom domain(s) + production `.vercel.app` URL).
   - Set `CORS_ORIGINS` to those exact comma-separated origins in production Render settings **before** tightening the unset fallback in code later.
   - Because `CORS_ORIGINS` unset currently falls back to `(["*"], False)` and the frontend uses `Authorization: Bearer` headers (zero `credentials: "include"` calls in `src/`), deploying this code will not break existing production browser requests.

---

## 5. Health-Check & Python Runtime Configuration

- **Health Check:** Set Render **Health Check Path** to `/health`.
  - `GET /health` and `HEAD /health` return HTTP `200` with `{"status": "ok", "redis": "not_configured"}` when `REDIS_URL` is omitted.
  - `/health` does **NOT** query Supabase, so staging will boot cleanly even before Stage 2 populates `dfckuvttlrodlvsefvqt`.
  - **Caveat:** HTTP `200` on `/health` confirms only process startup and Redis status — verify DB connectivity separately via `/auth/login` and authenticated `GET` endpoints after Stage 2 completes.
- **Python Runtime:** Pinned via [backend/.python-version](../../backend/.python-version) (`3.12.8`). Setting `PYTHON_VERSION=3.12.8` in Render env vars as well ensures consistency regardless of buildpack defaults.
- **Redis Confirmation:** Confirmed **optional** (`backend/cache.py`). Omitting `REDIS_URL` disables caching cleanly with zero errors and zero startup latency.

---

## 6. Deployment & Verification Checklist

### Pre-Deploy (Manual)
- [ ] Confirm original Supabase project (`qjfpwurfbanidryqaubw`) and production Render service (`bunkos-api`) are untouched.
- [ ] Review `git diff` locally before pushing/creating any staging branch.
- [ ] Create `bunkos-api-staging` manually in Render Dashboard with settings from Section 2.
- [ ] Set all required environment variables from Section 3 (double-check `SUPABASE_URL` points to `dfckuvttlrodlvsefvqt`).
- [ ] Leave `REDIS_URL` unset on staging.

### Post-Deploy Liveness Verification (Safe Before DB Migration)
- [ ] Build succeeds cleanly with Python `3.12.8` and `pip install -r requirements.txt` (record resolved `postgrest` version from build log for future pinning).
- [ ] Startup logs show zero `RuntimeError` / `KeyError` and Uvicorn listening on `$PORT`.
- [ ] `GET https://<bunkos-api-staging>.onrender.com/` returns HTTP `200` `{"status": "ok", "service": "BunkOS API"}`.
- [ ] `GET https://<bunkos-api-staging>.onrender.com/health` returns HTTP `200` `{"status": "ok", "redis": "not_configured"}`.
- [ ] Preflight `OPTIONS` request from configured staging origin returns matching `Access-Control-Allow-Origin` and **does not** echo unapproved origins.

### Post-Migration Smoke Tests (Only After Stage 2 Migrates `dfckuvttlrodlvsefvqt`)
- [ ] `POST /auth/login` succeeds for a verified account (proves `SUPABASE_SERVICE_ROLE_KEY` bypasses RLS on `public.users`).
- [ ] `GET /auth/me` with Bearer token returns expected user profile and station assignment.
- [ ] Read-only domain checks succeed (`/stations`, `/tanks`, `/inventory`, `/shifts`, `/fuel-prices`, `/control/overview`).
- [ ] Confirm `approve_inventory_adjustment` RPC exists with `service_role` execute grant (no `PGRST202` / `42501`).
- [ ] Preview frontend deployment with `NEXT_PUBLIC_API_URL` pointing to `bunkos-api-staging` works end-to-end without CORS errors.

### Pre-Merge Check for Production Branch
- [ ] Verify in **production** Render Dashboard (`bunkos-api`) that `SUPABASE_SERVICE_ROLE_KEY` is explicitly set and non-empty **before** merging `backend/database.py` to production.

---

## 7. Rollback Instructions

- **Staging rollback (if `bunkos-api-staging` fails or misbehaves):**
  - Suspend or delete `bunkos-api-staging` in the Render Dashboard. Zero impact on production `bunkos-api` or original Supabase `qjfpwurfbanidryqaubw`.
  - If a staging code commit caused an issue, revert the commit on the staging branch and redeploy `bunkos-api-staging`.
- **Code rollback (local, before committing):**
  - Revert only the 3 modified/added files: `backend/database.py`, `backend/main.py`, and remove `backend/.python-version`.
- **Production cutover rollback (future Stage 4 only):**
  - Keep `qjfpwurfbanidryqaubw` intact in read-only standby; revert the 3 `SUPABASE_*` env vars on production `bunkos-api` and redeploy.
