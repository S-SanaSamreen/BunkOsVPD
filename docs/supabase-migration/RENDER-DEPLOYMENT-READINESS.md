# BunkOS VPD — Render Deployment Readiness (Pre-Migration)

**Assessment Date:** 2026-12-24
**Repository:** `BunkOsVPD` (repo root)
**Target Supabase Destination:** `https://dfckuvttlrodlvsefvqt.supabase.co`
**Mode:** Strictly **READ-ONLY** (no deployments, no code edits, no DB mutations, no env changes, no Git commits/pushes)

> **Important Note on Live State:** No deployment was executed and no Render/Vercel dashboards were inspected directly. This assessment is verified from repository configuration and source code only.

---

## 1. Verified Deployment Configuration

Inspected files: [render.yaml](../../render.yaml), [backend/requirements.txt](../../backend/requirements.txt), [backend/main.py](../../backend/main.py), [backend/database.py](../../backend/database.py), [backend/auth_utils.py](../../backend/auth_utils.py), [backend/cache.py](../../backend/cache.py), and all 32 Python files in `backend/`.

| Setting | Current `render.yaml` / Repo Value | Recommended Render Setting | Notes |
|---|---|---|---|
| **Service Type** | `web` | `web` (Web Service) | Stateless HTTP API |
| **Service Name** | `bunkos-api` | Prod: `bunkos-api` / Staging: `bunkos-api-staging` | Do not collide with existing prod service |
| **Runtime** | `python` | `python` | **No `PYTHON_VERSION`, `.python-version`, or `runtime.txt` pinned** — add `PYTHON_VERSION` env var (`3.11.x` or `3.12.x`) |
| **Root Directory** | `backend` | `backend` | Matches all internal imports (`from routers import ...`, `from database import supabase`, etc.) |
| **Build Command** | `pip install -r requirements.txt` | `pip install -r requirements.txt` | Verify clean wheel build on pinned Python 3.11/3.12 |
| **Start Command** | `uvicorn main:app --host 0.0.0.0 --port $PORT` | `uvicorn main:app --host 0.0.0.0 --port $PORT` | Optional future flag: `--proxy-headers` |
| **Health Check Path** | *Omitted in `render.yaml`* | `/health` | Supports `GET` and `HEAD`; returns HTTP `200` |
| **Filesystem / Disk** | None needed | Stateless (no persistent disk) | Zero local file writes found in `backend/` |
| **Workers** | Default (1 worker) | Keep 1 worker initially | `_ThreadLocalSupabaseProxy` isolates sync clients per thread safely |

### Dependency & Import Verification
- **AST Syntax Check:** **0 syntax errors** across all **32** `.py` files in `backend/`.
- **Import Path Check:** **0** `backend.`-prefixed imports and **0** `..` relative imports. All imports resolve cleanly when `rootDir: backend`.
- **Cross-router imports** (valid with `rootDir: backend`):
  - `insights.py` → `from routers.inventory import ensure_station_inventory_initialized`
  - `lubricants.py` → `from routers.reconciliations import refresh_draft_reconciliation_expected`
  - `meter_readings.py` → `from routers.reconciliations import refresh_draft_reconciliation_expected`
  - `shifts.py` → `from routers.inventory import ensure_station_inventory_initialized, _calculate_stock_status`
- **Third-Party Imports vs `backend/requirements.txt`:**

| Imported Module | Package in `requirements.txt` | Pinned Version | Status |
|---|---|---|---|
| `fastapi` | `fastapi` | `0.115.0` | Declared |
| `uvicorn` (start cmd) | `uvicorn` | `0.30.6` | Declared |
| `supabase` | `supabase` | `2.7.4` | Declared |
| `dotenv` | `python-dotenv` | `1.0.1` | Declared |
| `httpx` | `httpx` | `0.27.2` | Declared |
| `redis` | `redis` | `5.2.1` | Declared |
| `postgrest` (`backend/routers/inventory.py:6`) | *Not listed directly* | Transitive via `supabase==2.7.4` | **Minor fragility** — pin explicitly in future PR |

- **Python Version Compatibility:** `backend/database.py` uses PEP 604 union syntax (`httpx.AsyncClient | None`, `dict | None`), requiring **Python 3.10+**. Local environment is Python `3.15.3`; **do NOT let Render default to bleeding-edge Python** without testing `supabase==2.7.4` / `pydantic-core` wheels. Pin `PYTHON_VERSION` to `3.11.x` or `3.12.x` in Render service env vars.
- **Deprecation Note:** `datetime.utcnow()` is used across `fuel_prices.py`, `meter_readings.py`, `reconciliations.py`, and `shifts.py` (deprecation warnings on Python 3.12+, not a startup or runtime blocker).

---

## 2. Build and Start Commands

```bash
# Root Directory
backend

# Build Command
pip install -r requirements.txt

# Start Command
uvicorn main:app --host 0.0.0.0 --port $PORT
```

Both commands match `render.yaml` and require **no** code changes to run.

---

## 3. Health-Check Details & Startup Without Database

| Check | Endpoint / Behavior | Result |
|---|---|---|
| **Root endpoint** | `GET /` and `HEAD /` (`backend/main.py:73-75`) | Returns `{"status": "ok", "service": "BunkOS API"}` (HTTP `200`) |
| **Health endpoint** | `GET /health` and `HEAD /health` (`backend/main.py:78-89`) | Checks **Redis only**; returns HTTP `200` in all 3 cases: `not_configured`, `connected`, or `error: <exc>` |
| **Does `/health` query Supabase?** | No | **Correctly decoupled from DB** for liveness checks — Render won't restart-loop during transient DB issues or pre-migration boot |
| **Can app start without DB *network* connectivity?** | **Yes** | `create_client()` is lazy inside `_ThreadLocalSupabaseProxy._get_client()` (`backend/database.py:26-31`); no DB calls occur at import/startup |
| **Can app start without DB *env vars*?** | **No (hard crash)** | `backend/database.py:12-13` reads `os.environ["SUPABASE_URL"]` and falls back to `os.environ["SUPABASE_ANON_KEY"]` at **module import time** — missing vars raise `KeyError` before Uvicorn binds `$PORT` |

> **Important Limitation:** A passing `/health` check (`200 OK`) proves only that FastAPI/Uvicorn booted (and reports Redis status). It does **NOT** verify Supabase reachability, `SUPABASE_SERVICE_ROLE_KEY` validity, RLS bypass, schema completeness, or `approve_inventory_adjustment` RPC availability. Use authenticated smoke tests (e.g., `POST /auth/login` + protected `GET`) to verify DB readiness.

---

## 4. Required Environment Variable Names

> **Never reveal, commit, or paste secret values.** Variable **names** only.

| Variable Name | In `render.yaml`? | Required? | Purpose | Staging Value Target |
|---|:-:|---|---|---|
| `SUPABASE_URL` | Yes (`sync: false`) | **Required at startup** | Supabase PostgREST base URL (`database.py:12`) | `https://dfckuvttlrodlvsefvqt.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes (`sync: false`) | **CRITICAL Required at runtime** | Bypasses RLS on all 40 tables & executes `approve_inventory_adjustment` (`database.py:13`) | Destination service-role key (**server-side only!**) |
| `SUPABASE_ANON_KEY` | Yes (`sync: false`) | Fallback only (avoid relying on it) | Currently fallback in `database.py:13` if service-role key is unset | Destination anon key (keep aligned) |
| `JWT_SECRET` | **No** | **Strongly Recommended** | HS256 signing key for custom FastAPI JWTs (`auth_utils.py:14`) | Strong random secret (staging: new unique value; prod cutover: **preserve existing prod value!**) |
| `JWT_EXPIRE_SECONDS` | No | Optional (default `86400`) | Access token TTL in seconds (`auth_utils.py:15`) | Leave default unless customized |
| `JWT_REFRESH_EXPIRE_SECONDS` | No | Optional (default `604800`) | Refresh token TTL in seconds (`auth_utils.py:16`) | Leave default unless customized |
| `REDIS_URL` | **No** | Optional | Redis connection URL for fail-safe caching (`cache.py:10`, `main.py:80`) | Omit for staging (or use dedicated staging Redis — **never share prod Redis!**) |
| `PYTHON_VERSION` | **No** | **Strongly Recommended** | Render build-time Python version selector | e.g. `3.11.11` or `3.12.8` |
| `PORT` | Render-managed | Auto-injected | Listening port for Uvicorn | Managed by Render |

---

## 5. Redis Requirements

- **Verdict: OPTIONAL (fail-safe).**
- **Evidence:**
  - `backend/cache.py:10-21`: If `REDIS_URL` is unset or empty, `_get_client()` returns `None` and all cache operations (`cache_get`, `cache_set`, `cache_delete_prefix`) silently no-op.
  - Cache errors are caught and ignored (`except Exception: return None` / `pass`) with `socket_connect_timeout=2` and `socket_timeout=2`.
  - Only **2 routers** use Redis:
    1. `fuel_prices.py` — key prefix `fuel_prices:`, TTL `300`s
    2. `insights.py` — key `insights:dashboard:control`, TTL `30`s
  - `/health` returns HTTP `200` with `{"status": "ok", "redis": "not_configured"}` when omitted.
- **Staging Guidance:** Omit `REDIS_URL` on staging (or provision a separate instance). **Never point staging at the production Redis instance**, or staging price updates/insights will pollute or flush production caches.
- **Minor Operational Note:** If `REDIS_URL` is set to a slow/unreachable endpoint, every cache lookup can block up to ~2 seconds before failing open.

---

## 6. CORS Configuration & Frontend Origins

- **Current Configuration (`backend/main.py:37-43`):**
  ```python
  app.add_middleware(
      CORSMiddleware,
      allow_origins=["*"],
      allow_credentials=True,
      allow_methods=["*"],
      allow_headers=["*"],
  )
  ```
- **Frontend Auth Mechanism:** `src/lib/api/client.ts` sends `Authorization: Bearer <accessToken>` headers from `sessionStorage` (NOT cookies).
- **Risk:** Pairing `allow_origins=["*"]` with `allow_credentials=True` is overly permissive (Starlette reflects the caller's `Origin` header, effectively allowing any website to issue credentialed cross-origin requests).
- **Known Frontend Origins in Repo:** Only `http://localhost:3000` is documented in `README.md`. **Production Vercel domain(s) and Preview URL pattern are NOT present in the repo (`NOT VERIFIED`)** — confirm exact domains in the Vercel dashboard.
- **Recommended Hardening (future PR, NOT implemented now):**
  - Read comma-separated allowed origins from a `CORS_ORIGINS` env var (exact Vercel production domain, staging/preview domain if needed, and `http://localhost:3000`).
  - Set `allow_credentials=False` unless cookie-based auth is later adopted.
  - Restrict `allow_headers` (`Authorization`, `Content-Type`) and `allow_methods` (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`, `HEAD`).
- **Pre-migration impact:** Does not block staging deployment, as all origins currently pass CORS.

---

## 7. Silent Anon-Key Fallback Risk (`backend/database.py:13`)

### Verified Finding
`backend/database.py:12-13`:
```python
SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.environ["SUPABASE_ANON_KEY"]
```

- **Confirmed Risk:** If `SUPABASE_SERVICE_ROLE_KEY` is **unset, misspelled, or blank (`""`)**, the code **silently falls back** to `SUPABASE_ANON_KEY` instead of failing fast!
- **Impact:** All **40** tables in `backend/schema.sql` have `ENABLE ROW LEVEL SECURITY` with **0** policies in repository SQL. With the anon key, every PostgREST read/write is denied or returns empty rows — breaking `/auth/login`, dashboards, and `approve_inventory_adjustment` RPC (`42501` → HTTP `503`) with confusing symptoms instead of a clear startup error.

### Proposed Safe Fix (Documented Only — Do NOT Implement Yet)
In a separate PR after preflight review, replace lines 12–13 with fail-fast validation that never prints secret values:
```python
SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
if not SUPABASE_URL:
    raise RuntimeError("SUPABASE_URL must be configured.")

SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
if not SUPABASE_SERVICE_ROLE_KEY:
    raise RuntimeError(
        "SUPABASE_SERVICE_ROLE_KEY must be configured (refusing to fall back to SUPABASE_ANON_KEY)."
    )

SUPABASE_KEY = SUPABASE_SERVICE_ROLE_KEY
```
*(Similarly, consider requiring `JWT_SECRET` in production rather than silently falling back to `"bunkos-dev-jwt-secret-change-in-production"`.)*

---

## 8. Security Risks Summary (Separate from Build Blockers)

| ID | Severity | Risk | Status |
|---|---|---|---|
| SEC-R1 | **CRITICAL** | Silent fallback from `SUPABASE_SERVICE_ROLE_KEY` to `SUPABASE_ANON_KEY` (`database.py:13`) | Verified — mitigate via strict env check on Render & future fail-fast code fix |
| SEC-R2 | **CRITICAL** | Hardcoded default `JWT_SECRET` fallback (`auth_utils.py:14`), not listed in `render.yaml` | Verified — explicitly set `JWT_SECRET` in Render |
| SEC-R3 | **HIGH** | `CORS` uses `allow_origins=["*"]` with `allow_credentials=True` (`main.py:39-40`) | Verified — restrict via `CORS_ORIGINS` post-migration |
| SEC-R4 | **HIGH** | Missing `require_roles`/station/dealer checks on some authenticated routes (`fuel_prices`, `meter_readings`, `reconciliations`, `shifts`, `users` GET, `settings` user routes, `inventory` approve RPC) | Verified — see [security-and-rls-audit.md](security-and-rls-audit.md) |
| SEC-R5 | **HIGH** | Default password `"password123"` when creating users without password (`users.py:152`) | Verified — track for hardening PR |

---

## 9. Deployment Blockers & Conditions

### Actual Code/Build Blockers Found
- **None** for Python syntax or import resolution (`0` syntax errors, `0` broken module paths, `0` mandatory local files or disks).

### Conditions That MUST Be Satisfied Before Staging / Production Deploy
| # | Condition | Severity | Reason |
|---|---|---|---|
| C-1 | Pin `PYTHON_VERSION` (e.g., `3.11.11` or `3.12.8`) in Render env vars | **HIGH** | `render.yaml` has no Python version pin; avoids build failures for `supabase==2.7.4` / `fastapi==0.115.0` on newer Render default Python |
| C-2 | Set valid, non-empty `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` | **CRITICAL** | Missing vars crash at import time; blank service-role key silently falls back to anon key and breaks all RLS tables |
| C-3 | Set strong `JWT_SECRET` (new secret for staging; preserve existing value for prod cutover) | **HIGH** | Prevents running on the hardcoded dev fallback |
| C-4 | Set `healthCheckPath: /health` in Render service settings | **MEDIUM** | `render.yaml` omits it; ensures Render uses the non-DB `/health` endpoint |
| C-5 | Do **not** point staging traffic at DB endpoints as "ready" until Stage 2 migrates `dfckuvttlrodlvsefvqt` (40 tables + `approve_inventory_adjustment` RPC) | **CRITICAL** | Staging can boot & pass `/health`, but DB-backed routes will fail until destination DB schema/data/RPC are populated |
| C-6 | Explicitly test `pip install -r requirements.txt` on Render (and pin `postgrest` directly in a future PR) | **MEDIUM** | Confirm clean wheel build on Render Linux environment |

---

## 10. Separate Staging Render Service Assessment

**Can a separate staging Render service be deployed safely without replacing production?**
**YES — fully safe when isolated:**

- `bunkos-api` is stateless with zero local disk state and zero hardcoded Supabase URLs/project IDs.
- Creating a **separate** Render Web Service (e.g., `bunkos-api-staging`) pointing to `https://dfckuvttlrodlvsefvqt.supabase.co` will **not** affect the existing production service or original Supabase project (`qjfpwurfbanidryqaubw`).
- **Isolation rules:**
  1. Create `bunkos-api-staging` manually in the Render Dashboard — **do NOT run Blueprint sync** against the existing production `render.yaml` service.
  2. Omit `REDIS_URL` (or use a separate staging Redis) — never share production Redis.
  3. Generate a distinct staging `JWT_SECRET`.
  4. Never point production Vercel `NEXT_PUBLIC_API_URL` at `bunkos-api-staging`.
  5. Do **not** run destructive write tests on `dfckuvttlrodlvsefvqt` if it already holds migrated genuine business data (wait or use designated test records).

---

## 11. Staging Deployment Procedure (When Approved)

1. Confirm Stage 2 destination DB readiness on `dfckuvttlrodlvsefvqt` (40 tables + `inventory_approval.sql` RPC + RLS + data imported) — or accept that only `/` and `/health` will succeed before Stage 2 completes.
2. In Render Dashboard → **New → Web Service** (connect repo & desired branch):
   - Name: `bunkos-api-staging`
   - Runtime: `Python`
   - Root Directory: `backend`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - Health Check Path: `/health`
3. Configure staging environment variables (**names only — enter values directly in Render UI**):
   - `PYTHON_VERSION` = `3.11.11` (or `3.12.8`)
   - `SUPABASE_URL` = `https://dfckuvttlrodlvsefvqt.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY` = *(destination service-role key)*
   - `SUPABASE_ANON_KEY` = *(destination anon key)*
   - `JWT_SECRET` = *(new strong staging secret)*
   - Omit `REDIS_URL` (unless using a dedicated staging Redis)
4. Trigger deploy and inspect Render build & startup logs for zero `KeyError`, zero dependency errors, and Uvicorn listening on `$PORT`.
5. Verify liveness: `GET /` and `GET /health` return HTTP `200`.
6. Once `dfckuvttlrodlvsefvqt` is populated, run smoke tests:
   - `POST /auth/login` with a verified user account
   - `GET /auth/me` with returned Bearer token
   - Read-only checks on key domains (`/stations`, `/tanks`, `/inventory`, `/shifts`, `/fuel-prices`, `/control/overview`)
   - Confirm `approve_inventory_adjustment` is registered (no `PGRST202`/`42501` error when tested safely on non-prod data)
   - Verify frontend Preview deployment (`NEXT_PUBLIC_API_URL` → staging Render URL) loads end-to-end.

---

## 12. Production Cutover Procedure (After Staging Verification & Final Data Parity)

1. Confirm staging verification passed **100%** and final data parity checks on `dfckuvttlrodlvsefvqt` match `qjfpwurfbanidryqaubw`.
2. Announce brief maintenance window; pause/stop writes to production traffic.
3. Run final delta export/reconciliation from `qjfpwurfbanidryqaubw` to `dfckuvttlrodlvsefvqt` (if any writes occurred after staging snapshot).
4. In **Production Render service (`bunkos-api`)**, update **only**:
   - `SUPABASE_URL` → `https://dfckuvttlrodlvsefvqt.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY` → *(destination service-role key)*
   - `SUPABASE_ANON_KEY` → *(destination anon key)*
   - **Keep `JWT_SECRET` unchanged** (preserves active sessions) and keep `REDIS_URL` as-is (verify `PYTHON_VERSION` is pinned if modifying runtime settings).
5. Trigger redeploy of `bunkos-api` and confirm clean startup + `GET /health` → `200`.
6. If Redis is enabled, flush `fuel_prices:*` and `insights:dashboard:control`.
7. Update Vercel Production/Preview `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (if set) to `dfckuvttlrodlvsefvqt` and redeploy only if those vars are configured.
8. Run production read-only smoke tests (login per role, dashboards, key list endpoints) and monitor Render/Supabase logs.
9. Keep `qjfpwurfbanidryqaubw` intact in read-only standby for rollback (at least 7 days).
10. **Rollback (if critical failure occurs before new prod writes):** Revert the 3 `SUPABASE_*` env vars on Render `bunkos-api` back to `qjfpwurfbanidryqaubw`, redeploy, and flush Redis keys if enabled.

---

## 13. Pre-Deployment Checklist

- [ ] `PYTHON_VERSION` pinned (`3.11.x` or `3.12.x`) on Render service
- [ ] `rootDir` set to `backend`
- [ ] Build command verified: `pip install -r requirements.txt`
- [ ] Start command verified: `uvicorn main:app --host 0.0.0.0 --port $PORT`
- [ ] Health check path set to `/health`
- [ ] `SUPABASE_URL` set to `https://dfckuvttlrodlvsefvqt.supabase.co`
- [ ] `SUPABASE_SERVICE_ROLE_KEY` verified non-empty (exact destination service-role key; never exposed to frontend)
- [ ] `SUPABASE_ANON_KEY` aligned to destination project (or removed only after fail-fast code fix)
- [ ] `JWT_SECRET` explicitly configured (never dev fallback)
- [ ] `REDIS_URL` omitted for staging or pointed to isolated staging Redis
- [ ] Existing production Render service and `qjfpwurfbanidryqaubw` untouched during staging
- [ ] Staging smoke tests pass after destination DB migration completes
- [ ] Separate follow-up PR planned for fail-fast `SUPABASE_SERVICE_ROLE_KEY`, explicit `postgrest` pin, restricted `CORS_ORIGINS`, and RBAC hardening

---

## 14. Verdict

### **`READY WITH CONDITIONS`**

**Rationale:** The FastAPI backend has **zero syntax errors**, clean `rootDir: backend` imports, optional fail-safe Redis, stateless execution, lazy Supabase client creation, and a DB-independent `/health` endpoint — making it ready for an isolated **staging** Render Web Service (`bunkos-api-staging`) without affecting production. Deployment is conditional on pinning `PYTHON_VERSION`, explicitly setting `SUPABASE_URL`, non-empty `SUPABASE_SERVICE_ROLE_KEY`, and `JWT_SECRET`, configuring `healthCheckPath: /health`, and completing the `dfckuvttlrodlvsefvqt` migration (40 tables + `approve_inventory_adjustment` RPC) before running database-backed smoke tests or cutting over production.
