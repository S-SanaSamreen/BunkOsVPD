# Frontend–Backend API Compatibility Report (Phase 1)

This report compares all frontend service files (`src/features/**/services/*.ts`, `src/lib/**`, `src/components/layout/ShellContext.tsx`, `src/features/daily-work-reports/components/DailyWorkReportsView.tsx`) against the actual FastAPI implementation in `backend/`. No files were modified.

---

## 1. Compatibility Summary

| Metric | Count / Status |
|---|---|
| Total frontend `apiClient` call sites inspected (`src/`) | **193** |
| Frontend `apiClient` calls matching backend URL & HTTP method | **193 / 193 (100%)** |
| Broken / 404 frontend call URLs | **0** |
| Backend OpenAPI operations actively used by frontend (`183` total) | **179** |
| Backend OpenAPI operations unused by frontend | **4** (+ `GET /` root route = **5** total) |
| Endpoints / Contracts with functional or filter compatibility gaps | **19** (client-side filter/lookup workarounds or partial backend support) |

### Authentication & Header Handling (`src/lib/api/client.ts` & `src/lib/auth/auth-service.ts`)
- **Base URL**: `NEXT_PUBLIC_API_BASE_URL` (defaults to `http://localhost:8000/api/v1`).
- **Session Storage & Tokens**: Uses `sessionStorage` key `bunkos_auth_session` (NOT HTTP cookies), injecting `Authorization: Bearer <accessToken>` on authenticated requests.
- **401 Token Refresh**: `ApiClient` performs single-flight `POST /api/v1/auth/refresh` with `{ refreshToken }` and retries once cleanly. **Compatible** with `AuthService.refresh_session`.
- **Multipart Upload**: `ApiClient.upload` passes `FormData` without overriding `Content-Type` so browser sets multipart boundary automatically.
- **CORS**: Backend configures explicit origins from `CORS_ORIGINS` (`http://localhost:3000`, `http://127.0.0.1:3000`) allowing `Authorization`, `Content-Type`, and `X-Request-ID`. **Compatible**.

---

## 2. Matching Modules (Verified URL + Method + JSON Field Compatibility)

The following modules match in URL path, HTTP method, camelCase JSON schema, and auth requirements:
- **Auth**: `login`, `logout`, `me`, `refresh`, `forgot-password` (noting `logout` is stateless and `forgot-password` is a stub).
- **Control Plane**: `dashboard` (fixed `ControlDashboardOverview` payload), `organizations`, `stations`, `users`, `subscriptions`, `features`, `support-issues`, `audit-logs`.
- **Stations, Dispensers, Nozzles, Tanks, Suppliers, Users**: list, create, update, status toggle, and summary endpoints.
- **Forecourt Operations**: `fuel-prices`, `shifts`, `meter-readings`, `fuel-dispensing`, `sales`, `payment-reconciliations`.
- **Stock, Receipts, Dip Readings, Lubricants**: `inventory`, `movements`, `adjustments`, `fuel-receipts`, `dip-readings`, `lubricants/catalog`, `lubricants/sales`.
- **Governance & Reporting**: `credit`, `compliance`, `maintenance`, `audits`, `variances`, `verification-queue`, `notifications`, `settings`, `feedback/submissions`, `daily-work-reports/history`, `reports/{category}`, `analytics`, `manager/daily-operations`, `dashboard/{dealer|manager|attendant}`.

---

## 3. Compatibility Gaps, Workarounds & Mismatches

| # | Area / Module | Frontend Source | Backend Endpoint | Compatibility Issue / Mismatch | Severity |
|---|---|---|---|---|---|
| 1 | Daily Work Reports (Live Compilation) | `src/features/daily-work-reports/services/dailyWorkReportService.ts` | `/api/v1/daily-work-reports/history` | Backend only stores/loads generated report snapshots (`history`). Actual daily/3-day/monthly fuel sales, stock, expenses, shifts & employee activity are computed on the client from deterministic mock formulas; no backend aggregation endpoint exists. | High |
| 2 | Reports Filters Ignored | `src/features/reports/services/reportService.ts` | `GET /api/v1/reports/{category}` | Frontend `ReportFilter` defines `dateFrom`, `dateTo`, `fuelTypeId`, `search`, but service sends only `stationId` because backend accepts only `stationId`. | Medium |
| 3 | Analytics Date Filter Ignored | `src/features/analytics/services/analyticsService.ts` | `GET /api/v1/analytics` | Frontend `AnalyticsFilter` includes `dateRange`, but backend only accepts `stationId`. | Medium |
| 4 | Dip Readings All-Stations Fallback | `src/features/dip-readings/services/dipReadingService.ts` | `GET /api/v1/stations/{station_id}/dip-readings` | Backend only exposes station-scoped dip readings. When `filter.stationId` is `"ALL"` or omitted, frontend falls back to `"stn-01"`. | Medium |
| 5 | Shifts Summary Scoped Filters Ignored | `src/features/shifts/services/shiftService.ts` | `GET /api/v1/shifts/summary` | Frontend interface accepts `managerId` and `attendantId`, but backend accepts only `stationId`. | Low |
| 6 | Client-Side List Scanning for `get*ById` | `dispenserService.ts`, `tankService.ts`, `supplierService.ts`, `userService.ts`, `inventoryService.ts`, `salesService.ts` | Collection list routes | Backend lacks single-item `GET` endpoints for `/users/{id}`, `/suppliers/{id}`, `/stations/{sid}/dispensers/{id}`, `/stations/{sid}/tanks/{id}`, and `/inventory/{id}`, forcing frontend to fetch full collections and `.find()` locally. | Low |
| 7 | Client-Side Query Post-Filtering | `meterReadingService.ts`, `fuelDispensingService.ts`, `inventoryService.ts`, `fuelReceiptService.ts`, `salesService.ts`, `lubricantService.ts`, `attendantVerificationService.ts`, `varianceManagementService.ts` | Various `GET` routes | Filters such as `date`, `dateFrom`, `dateTo`, `dateRange`, `fuelTypeId`, `supplierId`, `attendantId`, `paymentMethod`, and `search` are not supported as backend query parameters on those endpoints, so frontend fetches broader sets and filters in memory. | Low |
| 8 | Lubricants Summary Scope | `src/features/lubricants/services/lubricantService.ts` | `GET /api/v1/lubricants/sales/summary` | Backend only accepts `stationId` and `saleDate`, ignoring `category`, `status`, `attendantId`, and `search` from `LubricantFilter`. | Low |
| 9 | Compliance Multipart Upload Unused | `src/features/compliance/services/complianceService.ts` | `POST /api/v1/compliance/documents/upload` | Backend supports multipart file upload, while `complianceService.createDocument` calls JSON `POST /api/v1/compliance/documents` (metadata + `attachmentName` only). | Low |
| 10 | Legacy Unused Next.js Route & Client | `src/app/api/submissions/route.ts`, `src/lib/supabase.ts` | `/api/v1/feedback/submissions` | Legacy Next.js in-memory `/api/submissions` route and unused `supabase.ts` helper still reside in `src/`, though active services now route to FastAPI. | Low |
| 11 | Client Fallback Catalog & Shell Defaults | `ShellContext.tsx`, `lubricantService.ts` | `/api/v1/stations/summary`, `/api/v1/lubricants/catalog` | Before authentication or while catalog fetches resolve, `ShellContext` and `lubricantService` initialize with mock constants (`mockStations`, `DEFAULT_LUBRICANT_CATALOG`, `LUBRICANT_SUGGESTIONS`). | Low |

---

## 4. Unused Backend Endpoints

Out of **184** registered routes (`183` OpenAPI operations + `1` root `/`):
- **5 routes** are not directly called by any `src/` `apiClient` call:
  1. `GET /` (root health/metadata)
  2. `GET /api/v1/health` (infrastructure / Render health check)
  3. `GET /api/v1/zones` (backend Zone Management implemented; no `zoneService.ts` in `src/`)
  4. `POST /api/v1/zones` (backend Zone Management implemented; no `zoneService.ts` in `src/`)
  5. `POST /api/v1/compliance/documents/upload` (superseded by JSON `POST /api/v1/compliance/documents` in frontend)
