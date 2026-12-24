# BunkOS VPD — Stage 1: Complete Supabase Migration Preflight Report

**Audit Date:** 2026-12-24
**Auditor Role:** Senior Supabase Database Migration Architect / PostgreSQL, FastAPI & Next.js Engineer
**Repository:** `BunkOsVPD` (repo root)
**Git Context (read-only):** Branch `master`, HEAD `bcd1b96` (`Merge pull request #33 from S-SanaSamreen/feat/shift-inventory-and-reconciliation-updates`)
**Original Supabase Project:** `qjfpwurfbanidryqaubw` (`https://qjfpwurfbanidryqaubw.supabase.co`)
**Destination Supabase Project:** `dfckuvttlrodlvsefvqt` (`https://dfckuvttlrodlvsefvqt.supabase.co`)
**Audit Mode:** Strictly **READ-ONLY** (no DB writes, no source code edits, no env edits, no deployments, no Git mutations)

> **Finding Status Legend**
> - **VERIFIED** — Directly confirmed from repository files, SQL definitions, or read-only local tooling.
> - **INFERRED** — Logically derived from code patterns, conventions, or SQL definitions without direct runtime confirmation.
> - **NOT VERIFIED** — Requires live database, deployment dashboard, or runtime access not available in this session.
> - **BLOCKED** — Cannot be completed until external read-only connectivity or manual SQL query outputs are supplied.

---

## Companion Deliverables

1. [schema-inventory.md](schema-inventory.md) — Complete 40-table schema, PK/FK/UNIQUE/index catalog, logical relationships, SQL functions, and object ownership separation.
2. [data-migration-plan.md](data-migration-plan.md) — Dependency-ordered migration tiers (Tier 0 → Tier 2), seed-vs-genuine data assessment, integrity checks, cutover, and rollback plan.
3. [security-and-rls-audit.md](security-and-rls-audit.md) — Authentication implementation, RLS posture, security findings separated from migration blockers, and credential preservation checklist.
4. [deployment-environment-inventory.md](deployment-environment-inventory.md) — Frontend (Next.js/Vercel), Backend (FastAPI/Render), Redis, CORS, and exact environment variable cutover matrix.
5. [manual-inspection-queries.sql](manual-inspection-queries.sql) — Strictly read-only SQL inspection pack for both Original and Destination Supabase SQL Editors.

---

## 1. Executive Summary

- **Repository Audit Status — VERIFIED:** The entire repository was inspected. BunkOS VPD uses a **Next.js 16.3.7 (App Router)** frontend calling a **FastAPI 0.115.0** backend, which connects to Supabase PostgREST (`supabase-py 2.7.4` + pooled `httpx.AsyncClient`). The frontend's `src/lib/supabase.ts` client is **unused dead code** (zero imports anywhere in `src/`).
- **Schema Count Confirmed — VERIFIED (in repo):** `backend/schema.sql` defines exactly **40 public tables** (its header comment claiming "33 core tables" is stale), enables Row Level Security (`ENABLE ROW LEVEL SECURITY`) on all **40** tables, defines **19 secondary indexes**, and inserts **108 seed rows** across **34 tables**. All **40** tables are directly referenced by the FastAPI backend.
- **Custom SQL Function Found — VERIFIED (in repo):** `backend/inventory_approval.sql` defines **1 critical PostgreSQL RPC function**: `public.approve_inventory_adjustment(text, text, text)`, invoked by `backend/routers/inventory.py` line 402 via `supabase.rpc(...)`. It revokes execution from `PUBLIC, anon, authenticated` and grants it only to `service_role`.
- **Custom Auth Verified — VERIFIED (in repo):** BunkOS VPD does **NOT** use Supabase Auth (`auth.users` / GoTrue). It uses **custom FastAPI authentication** backed by `public.users.password_hash` (`pbkdf2_sha256$<salt>$<hex>`, 100,000 iterations) and custom **HS256 JWTs** (`JWT_SECRET`). Existing users will continue signing in seamlessly if `public.users` rows (exact IDs, emails, phones, `password_hash`, roles, statuses, station assignments) AND the production `JWT_SECRET` (if preserving active sessions) are preserved.
- **Hardcoded Project IDs — VERIFIED:** Zero references to `qjfpwurfbanidryqaubw` or `dfckuvttlrodlvsefvqt` exist anywhere in source code, SQL files, or `render.yaml`.
- **Live Database Connectivity — BLOCKED:** No Supabase MCP server, no `supabase` / `psql` / `pg_dump` CLI, and no local `.env*` files are present in this environment. Neither the **Original** (`qjfpwurfbanidryqaubw`) nor the **Destination** (`dfckuvttlrodlvsefvqt`) Supabase project was inspected directly.
- **Readiness Verdict:** **`NOT READY FOR STAGE 2`** — Live read-only inspection of both Supabase projects, live row counts, schema drift verification, RLS/trigger/function verification, storage/extension checks, and explicit demo-vs-genuine data approval are required before Stage 2 can begin.

---

## 2. Current Architecture

| Layer | Technology | Entry Points / Key Files | Status |
|---|---|---|---|
| Frontend | Next.js `16.3.7`, React `19.2.8`, TypeScript `5`, Tailwind CSS `4` | `src/app/`, `src/features/`, `src/lib/api/client.ts` | **VERIFIED** |
| Unused Frontend DB Client | `@supabase/supabase-js` `^2.120.0` | `src/lib/supabase.ts` (zero imports found in `src/`) | **VERIFIED** |
| Legacy Unused API Route | Next.js Route Handler (in-memory array) | `src/app/api/submissions/route.ts` (zero callers in `src/`) | **VERIFIED** |
| Backend API | FastAPI `0.115.0`, Uvicorn `0.30.6`, Python | `backend/main.py`, 26 routers in `backend/routers/`, `backend/stock_sync.py` | **VERIFIED** |
| DB Client (Sync) | `supabase==2.7.4` with thread-local proxy | `backend/database.py` (`_ThreadLocalSupabaseProxy`) | **VERIFIED** |
| DB Client (Async Helpers) | `httpx==0.27.2` pooled to `/rest/v1` | `backend/database.py` (`db_select`, `db_insert`, `db_update`, `db_upsert` — currently unused by routers) | **VERIFIED** |
| Auth & RBAC | Custom PBKDF2-SHA256 + HS256 JWT | `backend/auth_utils.py`, `backend/routers/auth.py`, `src/lib/auth/*` | **VERIFIED** |
| Optional Cache | Redis `5.2.1` (fail-safe) | `backend/cache.py`, used in `fuel_prices.py` & `insights.py` | **VERIFIED** |
| Hosting (Frontend) | Vercel (documented in `README.md`; no `vercel.json` in repo) | External Vercel dashboard settings | **INFERRED / NOT VERIFIED** |
| Hosting (Backend) | Render (`render.yaml` declares service `bunkos-api`, `rootDir: backend`) | External Render dashboard env vars | **VERIFIED (config)** / **NOT VERIFIED (live env)** |
| Database | Supabase PostgreSQL (PostgREST API; no direct `psycopg2`/`asyncpg`) | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_ANON_KEY` | **VERIFIED (code)** / **NOT VERIFIED (live DB)** |

### Data Flow

```text
Browser (Next.js on Vercel)
  └─ apiFetch() [NEXT_PUBLIC_API_URL + Bearer JWT from sessionStorage["bunkos_session_state"]]
       └─ FastAPI on Render (bunkos-api)
            ├─ Optional Redis cache (REDIS_URL) — fuel_prices:* & insights:dashboard:control
            └─ Thread-local supabase-py client (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)
                 └─ Supabase PostgREST (/rest/v1/<table> & /rest/v1/rpc/approve_inventory_adjustment)
                      └─ PostgreSQL (public schema: 40 tables + 1 RPC function)
```

---

## 3. Original Database Inventory (`qjfpwurfbanidryqaubw`)

> **Direct Live Inspection:** **BLOCKED** — No Supabase MCP, `psql`, `pg_dump`, `supabase` CLI, or `.env*` credentials are available in this session.
> **Repository Schema Baseline:** **VERIFIED** from `backend/schema.sql`, `backend/inventory_approval.sql`, and `backend/reconcile_inventory.sql`.

| Object Category | Repository Baseline | Status | Live DB (`qjfpwurfbanidryqaubw`) | Status |
|---|---:|---|---:|---|
| Public Tables | **40** | **VERIFIED** | Unknown (verify 40 vs drift) | **NOT VERIFIED** |
| Exact Row Counts (live) | N/A (108 seed rows in SQL) | **VERIFIED (SQL only)** | Unknown | **BLOCKED** |
| Columns across 40 tables | See [schema-inventory.md](schema-inventory.md) | **VERIFIED (SQL only)** | Unknown | **NOT VERIFIED** |
| Primary Keys | 40 PKs (all `TEXT`: 39 single-col + 1 composite `(organization_id, feature_key)`) | **VERIFIED (SQL only)** | Unknown | **NOT VERIFIED** |
| Foreign Keys (declared) | 43 FK constraints in `CREATE TABLE` (+ 1 redundant `ALTER TABLE nozzles` FK) | **VERIFIED (SQL only)** | Unknown | **NOT VERIFIED** |
| Unique Constraints (non-PK) | 15 unique constraints (`code`, `email`, `tank_id`, `customer_code`, `transaction_number`, `payment_number`, `key`, `name`, and 4 composite uniques) | **VERIFIED (SQL only)** | Unknown | **NOT VERIFIED** |
| Check Constraints | 0 declared in `schema.sql` | **VERIFIED (SQL only)** | Unknown | **NOT VERIFIED** |
| Secondary Indexes | 19 (`CREATE INDEX IF NOT EXISTS ...`) | **VERIFIED (SQL only)** | Unknown | **NOT VERIFIED** |
| RLS Enabled Tables | 40 / 40 tables | **VERIFIED (SQL only)** | Unknown | **NOT VERIFIED** |
| RLS Policies | 0 policies in repo SQL | **VERIFIED (SQL only)** | Unknown | **NOT VERIFIED** |
| SQL Functions (app-owned) | 1 (`public.approve_inventory_adjustment`) | **VERIFIED (SQL only)** | Unknown (confirm deployed!) | **NOT VERIFIED** |
| Triggers (app-owned) | 0 in repo SQL | **VERIFIED (SQL only)** | Unknown | **NOT VERIFIED** |
| Views / Materialized Views | 0 in repo SQL | **VERIFIED (SQL only)** | Unknown | **NOT VERIFIED** |
| Sequences | 0 in repo SQL (all PKs are `TEXT` IDs) | **VERIFIED (SQL only)** | Unknown | **NOT VERIFIED** |
| Custom Enums / Types | 0 in repo SQL | **VERIFIED (SQL only)** | Unknown | **NOT VERIFIED** |
| Extensions | None declared in repo SQL | **VERIFIED (SQL only)** | Unknown (Supabase defaults + custom) | **NOT VERIFIED** |
| Storage Buckets & Policies | None declared or called in repo | **VERIFIED (SQL/code)** | Unknown | **NOT VERIFIED** |

### Key Platform vs. Application Ownership Separation
- **Do NOT blindly recreate Supabase-managed schemas/objects:** `auth`, `storage`, `realtime`, `supabase_migrations`, `supabase_functions`, `extensions`, `pgsodium`, `vault`, `graphql`, `graphql_public`, `net`, `cron`, `pgbouncer`.
- **Application-owned objects to migrate:** All `public` schema tables (40 expected + any live-only tables discovered in manual inspection), app-owned functions (including `public.approve_inventory_adjustment`), any app-owned triggers/views/indexes/types/RLS policies discovered in `public`, and any user-created `storage.buckets` if present.
- Detailed inventory is in [schema-inventory.md](schema-inventory.md).

### Note on Stale Documentation & Incremental SQL Scripts
1. `backend/schema.sql` header comment (line 3) says *"Covers all 33 core tables"*, but the file defines **40 tables** — **VERIFIED**.
2. `backend/schema.sql` lines 379–382 include incremental `ALTER TABLE` statements (`nozzles.tank_id`, `meter_readings.pump_testing_litres`, `fuel_dispensing_records.pump_testing_litres`, `fuel_dispensing_records.actual_dispensed_quantity`). These columns already exist in the `CREATE TABLE` blocks above them, indicating historical schema evolution. Live DB schema drift MUST be checked with [manual-inspection-queries.sql](manual-inspection-queries.sql).
3. `backend/reconcile_inventory.sql` is an **operational `psql` script**, not a schema migration — do **NOT** execute it during migration unless performing an explicitly approved physical dip reconciliation.
4. `backend/test_inventory_approval.sql` is a **disposable test script** restricted to `current_database() = 'bunkos_inventory_test'` — do **NOT** run it against either Supabase project.

---

## 4. Destination Database Status (`dfckuvttlrodlvsefvqt`)

| Check | Result | Status |
|---|---|---|
| Is destination empty? | Unknown — no live read-only access | **NOT VERIFIED** |
| Do tables or migrations already exist? | Unknown | **NOT VERIFIED** |
| What extensions exist? | Unknown | **NOT VERIFIED** |
| Has any data already been imported? | Unknown | **NOT VERIFIED** |
| Are there conflicting objects? | Unknown | **NOT VERIFIED** |

> **Action Required:** Run Section A/B/C/G/H queries in [manual-inspection-queries.sql](manual-inspection-queries.sql) against `dfckuvttlrodlvsefvqt` in the Supabase SQL Editor to verify emptiness before planning Stage 2 DDL execution.

---

## 5. Authentication Findings

- **Auth Mechanism — VERIFIED:** **Custom FastAPI JWT authentication** backed by `public.users`. Despite `README.md` line 9 saying *"Supabase (PostgreSQL + Auth)"*, the application does **NOT** call `supabase.auth.*`, does **NOT** use `@supabase/ssr`, and does **NOT** rely on `auth.users`.
- **Password Hashing — VERIFIED:** `pbkdf2_sha256$<salt_hex_or_text>$<sha256_hex>` using `hashlib.pbkdf2_hmac("sha256", ..., 100_000)` (`backend/auth_utils.py:137-156`). Verified against seed hash in `backend/schema.sql:841-846` (matches `password123` with salt `bunkos_seed_salt_v1`).
- **Tokens — VERIFIED:** Custom HS256 JWTs signed with `JWT_SECRET` (default fallback if unset: `"bunkos-dev-jwt-secret-change-in-production"`). Access TTL defaults to `86400`s (24h), refresh TTL defaults to `604800`s (7d); `rememberMe=true` sets access TTL to refresh TTL.
- **Token Storage — VERIFIED:** Frontend stores the full `AuthSession` JSON in `sessionStorage` under key `bunkos_session_state` (`src/lib/api/client.ts:1`, `src/lib/auth/auth-service.ts:102-128`).
- **Authorization & Station Access — VERIFIED:** Roles are `DEALER_OWNER`, `STATION_MANAGER`, `PUMP_OPERATOR`, `SUPER_ADMIN`, `SUPPORT_AGENT`, `COMPLIANCE_AUDITOR`. Plane is `CONTROL` for the last three and `WEB` for the first three. `resolve_dealer_id()` and `get_authorized_station_ids()` enforce scoping **only where called**.
- **What MUST Be Preserved for Seamless Sign-In:**
  1. All genuine rows in `public.users` with exact `id`, `dealer_id`, `email`, `phone`, `password_hash`, `role`, `plane`, `status`, `station_ids`, `assigned_stations`, `permissions`.
  2. Matching `public.stations.id` values referenced inside `users.station_ids` / `users.assigned_stations` and `public.organizations.id` values matching `users.dealer_id`.
  3. Matching `JWT_SECRET` in Render if existing browser sessions should survive cutover (otherwise users simply sign in again with existing passwords).
  4. `SUPABASE_SERVICE_ROLE_KEY` in the backend so `auth_utils.py` and `routers/auth.py` can read/update `public.users` through RLS.
- **Decision on Auth Redesign:** **Do NOT migrate to Supabase Auth** during this database migration. There is no technical blocker requiring it.
- Full details and security issues are in [security-and-rls-audit.md](security-and-rls-audit.md).

---

## 6. RLS and Security Findings

Full analysis is in [security-and-rls-audit.md](security-and-rls-audit.md). Summary:

### RLS Posture
- **All 40 tables** in `backend/schema.sql` have `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` (**VERIFIED in repo**).
- **Zero `CREATE POLICY` statements** exist in repository SQL (**VERIFIED in repo**). Live policies in `qjfpwurfbanidryqaubw` are **NOT VERIFIED**.
- Because the FastAPI backend connects with `SUPABASE_SERVICE_ROLE_KEY` (when configured), it bypasses RLS. **CRITICAL MIGRATION BLOCKER IF MISCONFIGURED:** If the backend falls back to `SUPABASE_ANON_KEY` on the destination project (with RLS enabled and zero policies), **every API call including `/auth/login` will fail or return empty results** (`backend/database.py:13` silently falls back to `SUPABASE_ANON_KEY` if `SUPABASE_SERVICE_ROLE_KEY` is unset!).

### Security Issues (Separated from Migration Blockers)
| ID | Severity | Finding | Migration Blocker? | Status |
|---|---|---|---|---|
| SEC-01 | CRITICAL | `JWT_SECRET` has a hardcoded dev fallback in `backend/auth_utils.py:14` | No (post-cutover / env hygiene) | **VERIFIED** |
| SEC-02 | HIGH | `CORS` uses `allow_origins=["*"]` with `allow_credentials=True` in `backend/main.py:39-40` | No | **VERIFIED** |
| SEC-03 | HIGH | Missing role/station/dealer authorization checks on router-authenticated endpoints (`fuel_prices.py`, `meter_readings.py`, `reconciliations.py`, `shifts.py` check `get_current_user` only; `users.py` allows any authenticated user to read all users without dealer filter; `settings.py` allows any user to read/write any `user_id` settings) | No | **VERIFIED** |
| SEC-04 | HIGH | `users.py:152` defaults new users to password `"password123"` when omitted; `schema.sql` seed users share static salt `bunkos_seed_salt_v1` for `password123`; login UI embeds `MOCK_AUTH_USERS` quick-fill creds | No (flag for production hardening) | **VERIFIED** |
| SEC-05 | MEDIUM | `auth.py:57` loads **all rows** of `public.users` on every login and performs prefix matching (`email.startswith(ident)`) when `@` is absent | No (perf/security risk at scale) | **VERIFIED** |
| SEC-06 | MEDIUM | `inventory.py:402` calls `approve_inventory_adjustment` without checking whether `current_user` has access to the adjustment's station/dealer | No | **VERIFIED** |
| SEC-07 | LOW | `backend/routers/auth.py` `/forgot-password` is a stub (sends no email, stores no reset token) | No | **VERIFIED** |
| SEC-08 | LOW | `src/app/api/submissions/route.ts` is an unauthenticated in-memory Next.js route (appears unused; live code calls FastAPI `/submissions`) | No | **VERIFIED** |

---

## 7. Functions and Triggers Inventory

| Object | Schema | Type | Source File | Privileges | Used By | Status |
|---|---|---|---|---|---|---|
| `approve_inventory_adjustment(request_id text, reviewer text, review_note text)` | `public` | PL/pgSQL Function (`SECURITY INVOKER`, `search_path = public, pg_temp`, returns `SETOF public.inventory_adjustments`) | `backend/inventory_approval.sql` | `REVOKE ... FROM PUBLIC, anon, authenticated; GRANT ... TO service_role;` | `backend/routers/inventory.py:402` | **VERIFIED (repo)** / **NOT VERIFIED (live)** |
| Live-only functions (if any) | `public` | Unknown | Not in repo | Unknown | Unknown | **NOT VERIFIED** |
| App-owned triggers | `public` | None in repo SQL | N/A | N/A | N/A | **VERIFIED (repo)** / **NOT VERIFIED (live)** |

> **Migration Note:** In Stage 2, `backend/inventory_approval.sql` MUST be applied **after** `schema.sql` and **before** switching FastAPI traffic to the destination project. Otherwise `PATCH /inventory/adjustments/{id}/approve` returns HTTP `503` (`PGRST202` / `42501` handling in `inventory.py:412-413`).

---

## 8. Data Integrity Findings

- **Declared FK Graph — VERIFIED (in repo):** 40 tables form a **strict DAG with zero circular foreign-key dependencies**, cleanly ordered into 3 tiers:
  - **Tier 0 (11 tables, no declared FKs):** `fuel_types`, `stations`, `users`, `suppliers`, `lubricant_catalog`, `customer_submissions`, `credit_customers`, `organization_settings`, `organizations`, `subscription_plans`, `platform_features`.
  - **Tier 1 (19 tables, depend on Tier 0):** `tanks`, `dispensers`, `shifts`, `fuel_prices`, `fuel_price_revisions`, `daily_fuel_register`, `lubricant_sales`, `variances`, `credit_transactions`, `credit_payments`, `maintenance_records`, `compliance_documents`, `audit_logs`, `notifications`, `station_settings`, `user_settings`, `organization_subscriptions`, `organization_feature_overrides`, `support_issues`.
  - **Tier 2 (10 tables, depend on Tier 1 and/or Tier 0):** `nozzles`, `meter_readings`, `fuel_dispensing_records`, `payment_reconciliations`, `dip_readings`, `fuel_receipts`, `fuel_inventory`, `inventory_movements`, `inventory_adjustments`, `attendant_verifications`.
- **Undeclared (Logical) Relationships Requiring Audit — VERIFIED (in repo):**
  - `dealer_id` across 10 tables logically references `organizations.id` (no FK).
  - `customer_submissions.station_id` has no FK to `stations.id`.
  - `lubricant_sales.{shift_id, attendant_id, product_id, verified_by}` have no FKs.
  - `meter_readings.{dispenser_id, nozzle_id, recorded_by, verified_by}` have no FKs.
  - `fuel_dispensing_records.{dispenser_id, nozzle_id, opening_meter_reading_id, closing_meter_reading_id}` have no FKs.
  - `inventory_movements.(reference_type, reference_id)` is polymorphic.
  - `compliance_documents.previous_version_id` is a logical self-reference.
  - `users.{station_ids, assigned_stations}` and `shifts.attendant_ids` are `TEXT[]` ID arrays.
- **Unique & Business Constraints to Validate Live — NOT VERIFIED:** Duplicates, orphaned logical IDs, invalid `fuel_inventory` stock math (`opening_stock + fuel_received - fuel_dispensed + adjustments ≠ closing_stock`), and negative stock rows (note `test_inventory_approval.sql` hints at historical negative stock anomalies).
- Full strategy is in [data-migration-plan.md](data-migration-plan.md).

---

## 9. Demo Versus Genuine Data Assessment

- **Repository Seed Baseline — VERIFIED:** `backend/schema.sql` lines 824–1044 define **108 idempotent seed rows** across **34 tables** (6 tables have zero seed rows in `schema.sql`: `fuel_price_revisions`, `fuel_inventory`, `inventory_adjustments`, `daily_fuel_register`, `user_settings`, `organization_feature_overrides`).
- **Live DB Classification — BLOCKED:** Because live row inspection was unavailable, **ZERO live records have been classified as demo or genuine.**
- **Critical Caution:** Do **NOT** assume seeded IDs (`stn-01`, `usr-dealer-01`, `dealer-01`, `sup-01`, `tnk-01-01`, etc.) are disposable demo rows! Real station operations, users, shifts, receipts, and dip readings may have been entered **under** those seeded organization/station/user IDs (e.g. `backend/routers/stations.py`, `auth_utils.py`, and `settings.py` default to `'dealer-01'`!).
- **Policy:** Preserve **ALL** live data verbatim during migration unless specific rows are positively identified and explicitly approved for exclusion by the business owner after reviewing Section F queries in [manual-inspection-queries.sql](manual-inspection-queries.sql).

---

## 10. Storage and Extensions

| Item | Repository Evidence | Status | Live DB Check Needed |
|---|---|---|---|
| Supabase Storage usage | Zero `.storage` calls, zero bucket references in backend or frontend. `compliance_documents.attachment_url` and `users.avatar_url` exist as nullable `TEXT` columns only (`compliance.py` never even writes `attachment_url`!). | **VERIFIED (code)** | **NOT VERIFIED** — check `storage.buckets` and `storage.objects` in both projects |
| PostgreSQL Extensions | None declared in `schema.sql` or `inventory_approval.sql`. Standard Postgres built-ins suffice (`plpgsql`, `gen_random_uuid` not even needed because PKs are app-generated `TEXT`). | **VERIFIED (repo SQL)** | **NOT VERIFIED** — compare `pg_extension` between original and destination |
| Redis | Optional via `REDIS_URL`. Caches `fuel_prices:*` (300s TTL) and `insights:dashboard:control` (30s TTL). Fail-safe if absent. | **VERIFIED (code)** | Flush Redis keys after cutover if Redis is enabled on Render |

---

## 11. Deployment Dependencies

Full inventory is in [deployment-environment-inventory.md](deployment-environment-inventory.md).

- **Backend (Render — `bunkos-api`, config in `render.yaml`):**
  - Required: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (strongly required — fallback to `SUPABASE_ANON_KEY` breaks RLS!), `SUPABASE_ANON_KEY` (keep set or verify not relied upon).
  - Recommended / Optional: `JWT_SECRET` (preserve existing production value!), `JWT_EXPIRE_SECONDS`, `JWT_REFRESH_EXPIRE_SECONDS`, `REDIS_URL`.
- **Frontend (Vercel — no `vercel.json` in repo):**
  - Required: `NEXT_PUBLIC_API_URL` (unchanged if Render URL stays the same).
  - Present in `src/lib/supabase.ts` / `README.md` (currently unused): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — still update in Vercel Preview/Production to point to `dfckuvttlrodlvsefvqt` for consistency and to avoid referencing the retired project.
- **No hardcoded project URLs/IDs** exist in code (**VERIFIED**).

---

## 12. Migration Risks

| Risk ID | Severity | Risk Description | Mitigation |
|---|---|---|---|
| R-01 | **CRITICAL** | Live DB drift from `backend/schema.sql` (extra columns, tables, indexes, triggers, policies, or functions created manually in Supabase UI) | Run full [manual-inspection-queries.sql](manual-inspection-queries.sql) on `qjfpwurfbanidryqaubw` and diff against `schema-inventory.md` before Stage 2 DDL. |
| R-02 | **CRITICAL** | `approve_inventory_adjustment` missing or missing `GRANT EXECUTE ... TO service_role` on destination → HTTP `503` on adjustment approval | Apply `backend/inventory_approval.sql` after schema DDL and verify `pg_proc` + privileges. |
| R-03 | **CRITICAL** | Backend accidentally uses `SUPABASE_ANON_KEY` instead of `SUPABASE_SERVICE_ROLE_KEY` → RLS blocks **all** 40 tables including login | Explicitly set `SUPABASE_SERVICE_ROLE_KEY` on Render for `dfckuvttlrodlvsefvqt` and test `/auth/login` + `/health` + CRUD smoke checks. |
| R-04 | **HIGH** | Accidental deletion or skipping of genuine operational data attached to seeded IDs (`dealer-01`, `stn-01`, `usr-manager-01`, etc.) | Migrate 100% of verified rows preserving exact `TEXT` IDs; defer any demo cleanup to a separate approved post-migration task. |
| R-05 | **HIGH** | `fuel_inventory` / `daily_fuel_register` ledger discrepancies or orphaned logical references (e.g. `nozzles.tank_id`, `customer_submissions.station_id`) | Run Section E integrity queries before export and after import; compare exact row counts and numeric sums (`SUM(closing_stock)`, `SUM(amount)`, etc.). |
| R-06 | **HIGH** | Destination project (`dfckuvttlrodlvsefvqt`) not empty or already has conflicting tables/policies | Verify destination emptiness first; never overwrite unexpected objects. |
| R-07 | **MEDIUM** | Changing `JWT_SECRET` during cutover invalidates active user sessions | Copy existing production `JWT_SECRET` value safely (without printing) or plan brief re-login window. |
| R-08 | **MEDIUM** | Stale Redis cache (`fuel_prices:*`, `insights:dashboard:control`) serving pre-migration data | Flush cache keys or wait 300s after cutover. |
| R-09 | **MEDIUM** | Split-brain writes during cutover (Render writing to old DB while export runs) | Enforce brief maintenance/read-only window or stop Render writes before final delta dump and cutover. |
| R-10 | **LOW** | `stock_sync.py` auto-creates `fuel_inventory` rows on read if a tank lacks one (`ensure_station_inventory_initialized_rows`) | Import `fuel_inventory` rows faithfully before routing traffic to prevent synthetic 60% opening-stock initialization. |

---

## 13. Recommended Migration Order

1. **Complete Preflight Verification (Exit Gate for Stage 1):** Run [manual-inspection-queries.sql](manual-inspection-queries.sql) on BOTH `qjfpwurfbanidryqaubw` and `dfckuvttlrodlvsefvqt`. Reconcile schema drift, row counts, RLS policies, functions, triggers, extensions, and storage buckets.
2. **Freeze / Snapshot Original DB (Stage 2 Prep):** Take a verified full backup (`pg_dump` schema + data, or Supabase Backup) of `qjfpwurfbanidryqaubw` into a secure encrypted location (do **NOT** commit dumps to Git).
3. **Provision Destination Schema (Stage 2):** Apply verified `public` schema DDL (reconciled `schema.sql` **without** the `INSERT` seed block + any live-only objects) to `dfckuvttlrodlvsefvqt`. Apply `backend/inventory_approval.sql`. Replicate verified RLS status/policies and grants.
4. **Load Data in Dependency Order (Stage 3):** Import **Tier 0 → Tier 1 → Tier 2** preserving exact `TEXT` IDs, JSONB payloads, `TEXT[]` arrays, timestamps (`TIMESTAMPTZ`), and `NUMERIC` precision. Do **NOT** re-run `schema.sql` seed inserts after loading genuine data.
5. **Reconcile & Verify Data Parity (Stage 3 Gate):** Verify exact row counts for all 40+ tables, FK integrity, logical-ref integrity, `fuel_inventory` sums, `credit_customers` balances, `users` hash format (`pbkdf2_sha256$...`), and `approve_inventory_adjustment` existence/grants.
6. **Staged Cutover & Smoke Test (Stage 4):** Pause writes (brief maintenance window) → run final delta check → update Render env vars (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`) → flush Redis if configured → update Vercel env vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) → run end-to-end smoke tests (login for all roles, dashboards, reads, controlled writes). Keep `qjfpwurfbanidryqaubw` intact in read-only standby for rollback!
7. **Post-Migration Monitoring & Hardening (Stage 5):** Monitor Render/Vercel/Supabase logs for 48–72 hours before decommissioning the original project. Address security findings (`SEC-01` through `SEC-08`) in a separate PR.

---

## 14. Required Manual Actions

1. Open Supabase SQL Editor for **Original (`qjfpwurfbanidryqaubw`)** and execute [manual-inspection-queries.sql](manual-inspection-queries.sql). Save outputs privately (redact any personal/sensitive fields if sharing externally; never share secrets/passwords/hashes!).
2. Open Supabase SQL Editor for **Destination (`dfckuvttlrodlvsefvqt`)** and execute Sections A, B, C, G, and H of [manual-inspection-queries.sql](manual-inspection-queries.sql) to confirm it is empty and check installed extensions.
3. Check **Render Dashboard** (`bunkos-api`) to confirm which environment variable **names** are configured (specifically whether `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, and `REDIS_URL` are set — do **not** paste values).
4. Check **Vercel Dashboard** to confirm configured environment variable **names** for Production/Preview and whether `NEXT_PUBLIC_SUPABASE_*` are set.
5. Confirm whether **Supabase Backups / PITR** or a direct Postgres connection string (read-only) will be used for Stage 2 export/import.
6. Review live row samples from Section F queries with the business owner to approve any demo-vs-genuine data rules.

---

## 15. Unresolved Questions

1. Does the live Original database (`qjfpwurfbanidryqaubw`) have any tables, columns, views, indexes, triggers, functions, or RLS policies that differ from `backend/schema.sql` and `backend/inventory_approval.sql`?
2. Is `public.approve_inventory_adjustment` currently deployed in `qjfpwurfbanidryqaubw` with exact signature and `service_role`-only grants?
3. Is `dfckuvttlrodlvsefvqt` completely empty (zero `public` tables, zero custom objects, zero imported rows, zero custom storage buckets)?
4. Are there any files stored in Supabase Storage (`storage.buckets` / `storage.objects`) despite zero code references?
5. Are any PostgreSQL extensions enabled beyond Supabase defaults in `qjfpwurfbanidryqaubw`?
6. Is Redis (`REDIS_URL`) active in production on Render?
7. Is `SUPABASE_SERVICE_ROLE_KEY` definitely set in Render (not relying on `SUPABASE_ANON_KEY`)?
8. Is `JWT_SECRET` explicitly configured in Render, or is the backend currently running on the hardcoded fallback?
9. Do any genuine business records exist inside seeded parent IDs (`dealer-01`, `stn-01`, `usr-manager-01`, etc.)?
10. What is the acceptable cutover maintenance window and target PostgreSQL region/version parity between `qjfpwurfbanidryqaubw` and `dfckuvttlrodlvsefvqt`?

---

## 16. Readiness Verdict

### **`NOT READY FOR STAGE 2`**

**Why:** While the repository architecture, all 40 schema tables, the `approve_inventory_adjustment` RPC, the custom authentication mechanism, and all deployment environment variable references are thoroughly **VERIFIED**, **both live Supabase databases (`qjfpwurfbanidryqaubw` and `dfckuvttlrodlvsefvqt`) remain uninspected (`BLOCKED` / `NOT VERIFIED`)**. Executing Stage 2 without verified live schema DDL, exact row counts, RLS policies, function/trigger parity, extension/storage checks, destination emptiness confirmation, and demo-vs-genuine data sign-off would violate data-safety requirements.

**Exit Criteria to Move to `READY FOR STAGE 2`:**
1. Manual read-only SQL inspection outputs provided for `qjfpwurfbanidryqaubw` and `dfckuvttlrodlvsefvqt`.
2. Any schema drift reconciled into an updated migration plan.
3. Destination project confirmed empty (or conflicts explicitly documented).
4. Data preservation scope confirmed (100% copy vs approved exclusions).
5. Render/Vercel environment variable **names** verified (confirming `SUPABASE_SERVICE_ROLE_KEY` is configured).
