# BunkOS VPD — Authentication, Security & RLS Audit

**Scope:** Repository code & SQL (`backend/auth_utils.py`, `backend/routers/auth.py`, all 26 routers, `backend/schema.sql`, `backend/inventory_approval.sql`, `src/lib/auth/*`, `src/lib/api/client.ts`, `src/lib/supabase.ts`).
**Status:** **VERIFIED (repository)** | **NOT VERIFIED (live Supabase RLS policies & Render env values)**

---

## 1. Authentication Architecture Findings (VERIFIED)

- **Supabase Auth is NOT used.** Zero references to `supabase.auth.*`, `auth.users`, or `@supabase/ssr` exist in backend or frontend code (`README.md:9` claiming "PostgreSQL + Auth" is inaccurate/outdated).
- **Identity store:** `public.users` table.
- **Password hashing (`backend/auth_utils.py:137-156`):**
  - Format: `pbkdf2_sha256$<salt>$<sha256_hex>`
  - Algorithm: `hashlib.pbkdf2_hmac("sha256", password, salt, 100_000)`
  - Constant-time comparison via `hmac.compare_digest`.
  - Verified against seed hashes in `backend/schema.sql:841-846` (all 6 seed users match `password123` with static salt `bunkos_seed_salt_v1`).
- **JWT creation & validation (`backend/auth_utils.py:168-204`):**
  - Hand-rolled HS256 JWT (no external PyJWT/jose library).
  - Secret: `os.getenv("JWT_SECRET", "bunkos-dev-jwt-secret-change-in-production")`.
  - Access TTL: `JWT_EXPIRE_SECONDS` (default `86400`s / 24h; if `rememberMe=true`, equals `REFRESH_EXPIRE_SECONDS`).
  - Refresh TTL: `JWT_REFRESH_EXPIRE_SECONDS` (default `604800`s / 7d).
  - Claims: `sub` (`users.id`), `email`, `role`, `dealerId`, `type` (`"access"` or `"refresh"`), `iat`, `exp`.
  - Note: `/auth/refresh` (`backend/routers/auth.py:116-147`) checks `decode_jwt(token)` and active status, **without** enforcing `payload.get("type") == "refresh"` (so an access token can also be sent to `/auth/refresh`).
- **User lookup (`backend/routers/auth.py:52-71`):**
  - Fetches **all** rows from `public.users` into memory on every login attempt.
  - Matches `email` (lowercased exact) or `phone` (trimmed lowercased exact).
  - If `@` is not in `identifier`, falls back to `email.startswith(ident)` prefix matching!
- **Per-request validation (`backend/auth_utils.py:238-271`):**
  - Extracts `Authorization: Bearer <token>`.
  - Re-queries `public.users` by `id` on every authenticated request and verifies `status == "Active"`.
- **Frontend token storage & transport (`src/lib/api/client.ts`, `src/lib/auth/auth-service.ts`):**
  - Stores full `AuthSession` JSON in `sessionStorage["bunkos_session_state"]`.
  - `apiFetch()` attaches `Authorization: Bearer <accessToken>` on every call unless `skipAuth: true`.
  - `AuthGuard.tsx` and `guards.ts` perform **UX-only** role/plane route guards; security depends entirely on FastAPI.

### What Must Be Preserved for Zero-Disruption Sign-In
1. Every genuine row in `public.users` with exact `id`, `dealer_id`, `email`, `phone`, `password_hash`, `role`, `plane`, `status`, `station_ids`, `assigned_stations`, and `permissions`.
2. Referenced `public.stations.id` and `public.organizations.id` values.
3. Exact production `JWT_SECRET` on Render if active browser sessions should remain valid across cutover.
4. `SUPABASE_SERVICE_ROLE_KEY` on Render so FastAPI bypasses RLS on `public.users` and all other tables.

---

## 2. Row Level Security (RLS) Audit

- **Schema baseline (`backend/schema.sql:754-793`):** `ENABLE ROW LEVEL SECURITY` is executed on all **40** `public` tables — **VERIFIED (repo)**.
- **Policies in repo SQL:** **0** `CREATE POLICY` statements — **VERIFIED (repo)**.
- **Live DB policies (`qjfpwurfbanidryqaubw` & `dfckuvttlrodlvsefvqt`):** **NOT VERIFIED** — check via Section D of [manual-inspection-queries.sql](manual-inspection-queries.sql).
- **Implication:** With RLS enabled and zero policies, PostgreSQL denies all access to `anon` and `authenticated` roles by default (fail-closed, which is good for blocking direct PostgREST access via `NEXT_PUBLIC_SUPABASE_ANON_KEY`). **Only `service_role` bypasses RLS.**
- **Critical Migration Risk:** `backend/database.py:13` contains:
  ```python
  SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.environ["SUPABASE_ANON_KEY"]
  ```
  If `SUPABASE_SERVICE_ROLE_KEY` is accidentally omitted or misspelled in Render for the destination project, FastAPI silently falls back to `SUPABASE_ANON_KEY` and **every query returns empty/denied** (breaking login and all endpoints).

---

## 3. Router-by-Router Auth & Authorization Summary

| Router | Route Count | Auth Check | Role / Tenant Scoping Notes |
|---|---:|---|---|
| `auth.py` | 5 | Public: `/login`, `/refresh`, `/logout`, `/forgot-password`; Auth: `/me` | `/forgot-password` is a stub |
| `submissions.py` | 3 | Public `POST ""` (QR customer feedback); Auth + roles + station scope on GET/PATCH | Properly scoped |
| `control.py` | 18 | `require_roles(...)` on all routes | Platform roles enforced |
| `credit.py` | 10 | `require_roles(...)` + `resolve_dealer_id` | Well scoped |
| `stations.py` | 6 | `get_current_user` / `require_roles` + `get_authorized_station_ids` / `require_station_access` | Well scoped |
| `fuel_prices.py` | 3 | Router-level `Depends(get_current_user)` only | **No `require_roles` on `PUT /{price_id}`**; trusts `updatedBy` from request body |
| `meter_readings.py` | 9 | Router-level `Depends(get_current_user)` only | **No `require_roles` or station access check** |
| `reconciliations.py` | 9 | Router-level `Depends(get_current_user)` only | **No `require_roles` or station access check** |
| `shifts.py` | 12 | Router-level `Depends(get_current_user)` only | **No `require_roles` or station access check** |
| `users.py` | 6 | Auth on GET; `require_roles` on POST/PUT/PATCH | **GET lacks `resolve_dealer_id` / station scoping**; POST defaults password to `"password123"` |
| `inventory.py` | 11 | Auth on GET/POST; `require_roles` on sync/approve/reject | **`approve_adjustment` lacks station/dealer ownership check** |
| `settings.py` | 6 | Auth on GET/PUT user & org/station GET; `require_roles` on org/station PUT | **Any authenticated user can read/write another `user_id`'s settings** |
| Other 14 routers (`audits`, `compliance`, `dip_readings`, `dispensers`, `fuel_dispensing`, `fuel_receipts`, `insights`, `lubricants`, `maintenance`, `notifications`, `suppliers`, `tanks`, `variances`, `verifications`) | — | Mix of `get_current_user` and `require_roles` | Audit tenant isolation in a separate security hardening PR (not a DB migration blocker) |

---

## 4. Security Findings (Separated from Migration Blockers)

| ID | Severity | Finding | Location | Blocks Migration? |
|---|---|---|---|:-:|
| SEC-01 | CRITICAL | Hardcoded default `JWT_SECRET` fallback (`"bunkos-dev-jwt-secret-change-in-production"`) | `backend/auth_utils.py:14` | No (verify prod env!) |
| SEC-02 | HIGH | `CORSMiddleware` configured with `allow_origins=["*"]` + `allow_credentials=True` | `backend/main.py:39-40` | No |
| SEC-03 | HIGH | Missing `require_roles` / station / dealer scoping across `fuel_prices`, `meter_readings`, `reconciliations`, `shifts`, `users` GET, `settings` user endpoints | Multiple routers | No |
| SEC-04 | HIGH | Default password `"password123"` on user creation when omitted; static shared salt `bunkos_seed_salt_v1` in seed data; demo credentials embedded in login UI (`MOCK_AUTH_USERS`) | `backend/routers/users.py:152`, `backend/schema.sql:841-846`, `src/app/(auth)/login/page.tsx` | No |
| SEC-05 | MEDIUM | Login loads entire `users` table and permits prefix email matching without `@` | `backend/routers/auth.py:52-71` | No |
| SEC-06 | MEDIUM | `approve_inventory_adjustment` RPC caller does not verify station/dealer access before executing `service_role` RPC | `backend/routers/inventory.py:394-415` | No |
| SEC-07 | MEDIUM | `/auth/refresh` does not check `payload.get("type") == "refresh"` | `backend/routers/auth.py:126` | No |
| SEC-08 | LOW | Unused legacy Next.js route `src/app/api/submissions/route.ts` stores submissions in memory with no auth | `src/app/api/submissions/route.ts` | No |
| SEC-09 | LOW | Unused Supabase anon client initialized with placeholder fallback | `src/lib/supabase.ts` | No |
| SEC-10 | LOW | `/forgot-password` endpoint is a stub (no reset flow implemented) | `backend/routers/auth.py:155-167` | No |

### Actual Security-Related Migration Blockers
1. **Verify `SUPABASE_SERVICE_ROLE_KEY` is configured** in Render for `dfckuvttlrodlvsefvqt` (never expose it to Vercel or `NEXT_PUBLIC_*`).
2. **Verify `public.approve_inventory_adjustment` grants** match `REVOKE ... FROM PUBLIC, anon, authenticated; GRANT ... TO service_role;` so anon callers cannot invoke it via PostgREST.
3. **Verify live RLS policies** on `qjfpwurfbanidryqaubw` so any custom policies (if added in Supabase UI) are replicated faithfully on `dfckuvttlrodlvsefvqt`.
