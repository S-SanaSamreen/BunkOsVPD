# BunkOS VPD — Vercel Environment Variable Requirements

**Inspection Date:** 2026-12-24
**Repository:** `BunkOsVPD` (repo root)
**Scope:** Complete `src/` tree, root config files (`next.config.ts`, `eslint.config.mjs`, `tsconfig.json`, `postcss.config.mjs`, `package.json`), middleware/proxy check, API clients, auth services, and Next.js API routes.
**Mode:** Strictly **READ-ONLY** (no files modified, no secrets printed, no deployments).

---

## 1. Complete Environment Variable Inventory

Across the entire Next.js frontend and root configuration files, there are **exactly 3** `process.env` / `NEXT_PUBLIC_*` references across **2 files**:

| Variable Name | Code Location(s) | Required? | Actually Used at Runtime? | Scope (Build vs Runtime) | Staging Value |
|---|---|:-:|:-:|---|---|
| `NEXT_PUBLIC_API_URL` | [client.ts](../../src/lib/api/client.ts) (lines 4, 50) | **YES** | **Yes** — every API and auth call goes through `apiFetch()` | **Build-time** (inlined into client JS bundle) | `https://bunkos.onrender.com` *(no `/api` suffix)* |
| `NEXT_PUBLIC_SUPABASE_URL` | [supabase.ts](../../src/lib/supabase.ts) (line 3) | **NO** | **No** — `src/lib/supabase.ts` has **0 imports** anywhere in `src/` | **Build-time** (if ever imported) | `https://dfckuvttlrodlvsefvqt.supabase.co` *(optional; safe to keep aligned or omit)* |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | [supabase.ts](../../src/lib/supabase.ts) (line 4) | **NO** | **No** — `src/lib/supabase.ts` has **0 imports** anywhere in `src/` | **Build-time** (if ever imported) | Destination **anon** key from `dfckuvttlrodlvsefvqt` *(optional; safe to keep aligned or omit; public key only)* |

### Variables That Must NOT Be Added to Vercel
- **Do NOT set** `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, `REDIS_URL`, or any database password in Vercel — the Next.js frontend never reads them, and exposing them as `NEXT_PUBLIC_*` would leak server secrets to browsers.

---

## 2. Backend Base URL Format (`NEXT_PUBLIC_API_URL`)

- **Do NOT append `/api`.**
- **Exact expected format:** Scheme + host + optional port, **root path only** (trailing slashes are stripped automatically by `.replace(/\/+$/, "")` in [client.ts:4](../../src/lib/api/client.ts#L4)).
  - **Local dev (from `README.md:44`):** `http://localhost:8000`
  - **Staging (Vercel Preview):** `https://bunkos.onrender.com` *(no `/api` suffix)*
  - **Production (Vercel Production):** `https://<your-production-service>.onrender.com` *(no `/api` suffix)*

> **Safety Check:** Confirm in the Render Dashboard that `https://bunkos.onrender.com` is genuinely the **staging** service pointing to `https://dfckuvttlrodlvsefvqt.supabase.co` (and **not** the production service pointing to `qjfpwurfbanidryqaubw`) before assigning it to Vercel Preview or testing writes.

### Proof from Codebase
1. `apiFetch()` in [client.ts:53,73](../../src/lib/api/client.ts#L53) builds:
   ```ts
   const normalizedPath = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
   const res = await fetch(`${baseUrl}${normalizedPath}`, { ... });
   ```
2. Sample frontend calls pass root paths directly (e.g. `/auth/login`, `/auth/me`, `/control/overview`, `/insights/dashboard/control`, `/compliance`, `/credit/customers`, `/inventory/adjustments`).
3. FastAPI mounts **all 26 routers directly at root** in [backend/main.py](../../backend/main.py) with **no** `/api` prefix (`/auth`, `/stations`, `/tanks`, `/dispensers`, `/shifts`, `/meter-readings`, `/fuel-dispensing`, `/reconciliations`, `/fuel-prices`, `/lubricants`, `/dip-readings`, `/inventory`, `/fuel-receipts`, `/verifications`, `/variances`, `/submissions`, `/suppliers`, `/credit`, `/maintenance`, `/compliance`, `/audits`, `/notifications`, `/settings`, `/control`, `/insights`, `/users`).
4. Appending `/api` would send requests to `/api/auth/login` and fail with HTTP **`404 Not Found`**.

> **Note:** `ApiClient` constructor in [client.ts:127](../../src/lib/api/client.ts#L127) has a fallback string `"/api"` when `NEXT_PUBLIC_API_URL` is empty, but `apiFetch()` (which all services/auth use) explicitly throws `ApiError("NEXT_PUBLIC_API_URL is not configured.", 500)` if `NEXT_PUBLIC_API_URL` is unset ([client.ts:49-51](../../src/lib/api/client.ts#L49-L51)).

---

## 3. Frontend Supabase Variables & Unused Code Check

- **Are `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` actually used?** **No.**
  - Exhaustive search across all `*.ts` / `*.tsx` files under `src/` confirmed **zero imports** of `@/lib/supabase` or `src/lib/supabase.ts`.
  - Only `src/lib/supabase.ts` itself reads those two variables, with placeholder fallbacks (`"https://placeholder.supabase.co"` and `"placeholder"`).
  - The only other occurrence of `"supabase"` in `src/` is a comment in `src/features/dashboard/services/dashboardService.ts:11`.
  - `package.json` lists `@supabase/supabase-js: ^2.120.0`, which is currently unused at runtime.
- **Note for Vercel setup:** Even though unused, `README.md:45-46` lists both variables. If they are already configured in Vercel pointing to the original project (`qjfpwurfbanidryqaubw`), update them to `dfckuvttlrodlvsefvqt` (or remove them if cleaning up) to prevent stale references.

---

## 4. Middleware, Root Config & Next.js API Routes Check

| Item | Result | Env Vars Read |
|---|---|---|
| `middleware.ts` / `proxy.ts` / `instrumentation.ts` | **None exist** in repo | None |
| `vercel.json` | **Does not exist** in repo | None |
| `next.config.ts` | Empty default `NextConfig` | None |
| `eslint.config.mjs` / `tsconfig.json` | Standard Next.js / TS configs | None |
| `src/app/api/submissions/route.ts` | Only Next.js API route (legacy in-memory array; frontend uses FastAPI `/submissions` via `src/lib/customerSubmissions.ts`) | None |
| Raw `fetch()` calls in `src/` | **Only 2**, both inside `src/lib/api/client.ts` (lines 73, 136) | `NEXT_PUBLIC_API_URL` |

---

## 5. Build-Time vs. Runtime Behavior

- **Build-time variables (3):** `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
  - In Next.js, all `NEXT_PUBLIC_*` variables are statically embedded during `next build`.
  - **Whenever you change any of these values in Vercel, you MUST trigger a new deployment/rebuild** for the change to take effect.
- **Server/Runtime-only variables (0):** None exist anywhere in the Next.js codebase.
- **Note for Staging:** In Vercel, set the **Preview** environment's `NEXT_PUBLIC_API_URL` to `https://bunkos.onrender.com` (once verified as staging in Render), and keep the **Production** environment's `NEXT_PUBLIC_API_URL` untouched until production cutover.

---

## 6. Exact Staging Variable Set (Copy-Ready Summary)

| Vercel Env Var Name | Required? | Staging Value |
|---|:-:|---|
| `NEXT_PUBLIC_API_URL` | **Required** | `https://bunkos.onrender.com` |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional (unused at runtime) | `https://dfckuvttlrodlvsefvqt.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional (unused at runtime) | *(Destination public **anon** key from `dfckuvttlrodlvsefvqt` — enter directly in Vercel)* |

> **Final Read-Only Re-Verification (2026-12-24):** Re-scanned `src/`, root config files, `src/app/api/submissions/route.ts`, and `src/lib/auth/*` (`auth-service.ts`, `auth.ts`, `AuthContext.tsx`, `guards.ts`). Confirmed **0** imports of `src/lib/supabase.ts`, **0** direct Supabase calls from frontend code, **0** additional env vars required by API routes or auth services, and **0** secret values exposed.
