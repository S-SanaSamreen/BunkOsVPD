# BUNKOS VPD – Phase 2 Final API Testing Report

**Date:** 2026-12-03  
**Workspace:** `BunkOsVPD/backend`  
**Target Framework:** FastAPI + SQLAlchemy (`41` ORM tables, `184` registered routes / `183` OpenAPI operations)  
**Test Environment:** Isolated SQLite database per run (`APP_ENV=test`, `AUTH_USE_SUPABASE=false`) — zero impact on Supabase or user `.env` data.

---

## 1. Executive Summary & Overall API Health

Phase 2 functional verification tested the BUNKOS VPD backend end-to-end across positive workflows, multi-tenant RBAC boundaries, negative validation/error-handling paths, and state-machine transitions using an exported **Postman Collection v2.1** executed via **Newman**, alongside **Pytest** integration tests and the baseline **Phase 1 OpenAPI safe GET sweep**.

- **Initial Pre-Fix Newman Run (`newman_before.json`)**: `72` requests (`85` assertions) → **`78` assertions passed, `7` assertions failed** (`5` genuine backend validation/error-handling defects + `2` cascading test-data enum issues).
- **Fixes Applied & Verified**: Fixed `TankFormData.capacity` validation (`gt=0`), added explicit `BusinessValidationError` (`HTTP 422`) validation for unsupported `{action}` path parameters across `4` governance action endpoints, aligned `exceptions.py` HTTP status constant (`422`), updated Postman `TC-050` payload to use the strict `AdjustmentReason` enum (`"OTHER"`), and added Pytest regression tests.
- **Post-Fix Verification Run (`newman_after.json` + `pytest -v`)**:
  - **Newman Collection Suite:** **`72 / 72` requests passed (`85 / 85` assertions passed, `0` failures)** in `8.9s` (`avg 43ms`, `min 6ms`, `max 288ms`).
  - **Pytest Integration Suite:** **`8 / 8` integration test suites passed (`0` failures)** in `8.45s`.
  - **Phase 1 Non-Destructive Sweep (`API_Documentation_Report.md`):** **`101 / 101` safe checks passed (`91 / 91` OpenAPI `GET` routes + health/docs/auth/404/405 checks)**.

**Overall API Health Assessment:** **HEALTHY / PASSING** for all tested isolated-environment contracts, RBAC guards, multi-tenant isolation rules, business calculations, and negative validation paths. *(Note: Live Supabase Auth/DB runtime behavior is out of scope for isolated SQLite test runs and should be smoke-tested against staging credentials separately.)*

---

## 2. Test Coverage Summary

### 2.1 Combined Execution Matrix

| Suite / Verification Layer | Scope Covered | Total Cases / Checks | Passed | Failed | Execution Time |
|---|---|---:|---:|---:|---:|
| **Phase 1 Safe Non-Destructive Verification** | Root `/`, `/health`, `/docs`, `/redoc`, `/openapi.json`, Auth smoke, `91 / 91` OpenAPI `GET` endpoints, `404`/`405` routing checks | `101` checks | `101` | `0` | — |
| **Phase 2 Postman / Newman Collection** | `7` module folders covering `72` functional positive (`46`) & negative (`26`) flows across CRUD, RBAC, shifts, stock, governance & dashboards | `72` requests (`85` assertions) | `72` (`85` assertions) | `0` | `8.9s` |
| **Pytest E2E Integration Suite (`tests/test_api_integration.py`)** | Full API integration workflows + tenant isolation + defect regression assertions | `8` test suites | `8` | `0` | `8.45s` |

### 2.2 Positive vs. Negative Breakdown (Phase 2 Postman Suite)

| Test Polarity | Requests Executed | Passed (Post-Fix) | Failed (Post-Fix) | Key Scenarios Verified |
|---|---:|---:|---:|---|
| **Positive** | `46` | `46` | `0` | Multi-role logins (`SUPER_ADMIN`, `DEALER_OWNER`, `STATION_MANAGER`, `PUMP_OPERATOR`), JWT refresh & logout, Control dashboard/stations/orgs, zone/station/dispenser/nozzle/tank/supplier creation, fuel price updates, full shift lifecycle (`Create -> Start -> Meter -> Dispense -> Reconcile -> Submit -> Verify -> Close`), receipts & variance recalculation, dip readings, lubricant draft create/delete, credit payments, compliance documents & versions, maintenance creation, public feedback submission, daily work report save/fetch, sales report, and dealer/manager/attendant dashboards. |
| **Negative** | `26` | `26` | `0` | Invalid HTTP method (`405`), unknown path (`404`), bad password (`401`), missing fields (`422`), missing Bearer header (`401`), access token submitted to `/auth/refresh` (`401`), cross-plane RBAC denial (`403`), cross-tenant org/station isolation (`403`), non-existent org (`404`), duplicate zone/station codes (`409`), restricted role user-list access (`403`), zero tank capacity (`422`), zero/negative fuel price (`422`), closing < opening meter reading (`422`), premature shift close (`422`), missing `returnReason` (`422`), negative-stock adjustment approval (`422`), closing > opening lubricant count (`422`), non-positive credit payment (`422`), unsupported `{action}` path across maintenance/audits/variances/verification (`422`), and unauthenticated feedback review (`401`). |
| **Total** | **`72`** | **`72`** | **`0`** | **`85 / 85` Chai assertions passed** |

### 2.3 Newman Results by Module Folder (Post-Fix Run)

| Folder | Module Coverage | Total Requests | Positive | Negative | Assertions | Passed | Failed |
|---|---|---:|---:|---:|---:|---:|---:|
| `01. Health & Error Handling` | Health, 405 Method Not Allowed, 404 Not Found (`TC-001`–`TC-003`) | `3` | `1` | `2` | `4` | `3` | `0` |
| `02. Authentication & Session` | Multi-role login, `/auth/me`, refresh, forgot-password, logout (`TC-004`–`TC-016`) | `13` | `4` | `9` | `19` | `13` | `0` |
| `03. Control Plane & RBAC` | Control dashboard, stations filter, orgs CRUD, zones CRUD (`TC-017`–`TC-023`) | `7` | `4` | `3` | `9` | `7` | `0` |
| `04. Stations, Assets & Staff` | Tenant isolation, stations, dispensers, nozzles, tanks, suppliers, users, fuel pricing (`TC-024`–`TC-033`) | `10` | `5` | `5` | `10` | `10` | `0` |
| `05. Forecourt Operations` | Fuel pricing, shift lifecycle, meter readings, dispensing, payment reconciliations (`TC-034`–`TC-046`) | `13` | `9` | `4` | `16` | `13` | `0` |
| `06. Stock, Receipts & Lubricants` | Fuel receipts, inventory adjustments & negative stock guard, dip readings, lubricants (`TC-047`–`TC-055`) | `9` | `5` | `4` | `10` | `9` | `0` |
| `07. Governance & Reporting` | Credit, compliance, maintenance, audits, variances, verification queue, feedback, work reports, reports & dashboards (`TC-056`–`TC-072`) | `17` | `8` | `9` | `17` | `17` | `0` |
| **Total** | **All Core Backend Domains** | **`72`** | **`46`** | **`26`** | **`85`** | **`72`** | **`0`** |

*(Exact per-case specifications live in [`API_Test_Cases.md`](file:///c:/Users/windows10/Desktop/BUNKOS_PROTO/BunkOsVPD/backend/docs/phase2/API_Test_Cases.md).)*

---

## 3. Defects Identified, Root Causes & Verified Fixes

During initial Newman execution (`newman_before.json`), **`7` assertions failed** across **`7` test cases**: **`5` genuine backend API bugs** and **`2` cascading test-data issues**. All `5` backend bugs were resolved in code and verified by re-running both Newman and Pytest.

### 3.1 Defect & Resolution Matrix (Before vs. After)

| Test ID / Issue | Endpoint & Scenario | Expected Result | Actual Result (Before Fix) | Root Cause | Code Fix Applied | Actual Result (After Fix) |
|---|---|---|---|---|---|---|
| **`TC-031`** *(New API Bug)* | `POST /api/v1/stations/{station_id}/tanks` with `"capacity": 0` | `422 Unprocessable Entity` | **`201 Created`** (`"capacity": 0` accepted & persisted) | `TankFormData.capacity` in `app/schemas/assets.py` was typed as plain `int` without `Field(..., gt=0)`. | Added `capacity: int = Field(..., gt=0)` in [`assets.py`](file:///c:/Users/windows10/Desktop/BUNKOS_PROTO/BunkOsVPD/backend/app/schemas/assets.py#L69-L72). | **`422 Unprocessable Entity`** (`code: "REQUEST_VALIDATION_ERROR"`, `"Input should be greater than 0"`). |
| **`TC-061`** *(ISS-002)* | `POST /api/v1/maintenance/{id}/invalid-action` | `422 Unprocessable Entity` | **`500 Internal Server Error`** (`Internal Server Error`) | `action_map.get(action)` returned `None`, causing `GovernanceService.transition_maintenance` to raise an unhandled `ValueError`. | Guarded `if action not in action_map: raise BusinessValidationError(..., field="action")` in [`governance.py`](file:///c:/Users/windows10/Desktop/BUNKOS_PROTO/BunkOsVPD/backend/app/api/v1/endpoints/governance.py#L287-L290). | **`422 Unprocessable Entity`** (`code: "VALIDATION_ERROR"`, `field: "action"`, `"Unsupported maintenance action 'invalid-action'."`). |
| **`TC-062`** *(ISS-002)* | `POST /api/v1/audits/reconciliations/rec-var-01/invalid-action` | `422 Unprocessable Entity` | **`500 Internal Server Error`** (`Internal Server Error`) | Direct dict indexing `action_map[action]` raised an unhandled `KeyError`. | Guarded `if action not in action_map: raise BusinessValidationError(..., field="action")` in [`governance.py`](file:///c:/Users/windows10/Desktop/BUNKOS_PROTO/BunkOsVPD/backend/app/api/v1/endpoints/governance.py#L368-L371). | **`422 Unprocessable Entity`** (`code: "VALIDATION_ERROR"`, `field: "action"`, `"Unsupported reconciliation action 'invalid-action'."`). |
| **`TC-063`** *(ISS-002)* | `POST /api/v1/variances/rec-var-01/invalid-action` | `422 Unprocessable Entity` | **`500 Internal Server Error`** (`Internal Server Error`) | Direct dict indexing `action_map[action]` raised an unhandled `KeyError`. | Guarded `if action not in action_map: raise BusinessValidationError(..., field="action")` in [`governance.py`](file:///c:/Users/windows10/Desktop/BUNKOS_PROTO/BunkOsVPD/backend/app/api/v1/endpoints/governance.py#L413-L416). | **`422 Unprocessable Entity`** (`code: "VALIDATION_ERROR"`, `field: "action"`, `"Unsupported variance action 'invalid-action'."`). |
| **`TC-064`** *(ISS-002)* | `POST /api/v1/verification-queue/ver-01/invalid-action` | `422 Unprocessable Entity` | **`200 OK`** (`"status": "RETURNED"` silently applied!) | Ternary `target = "VERIFIED" if action == "verify" else "RETURNED"` treated any unknown `{action}` as `"return"` and mutated database state. | Added `if action not in ("verify", "return"): raise BusinessValidationError(..., field="action")` in [`governance.py`](file:///c:/Users/windows10/Desktop/BUNKOS_PROTO/BunkOsVPD/backend/app/api/v1/endpoints/governance.py#L463-L466). | **`422 Unprocessable Entity`** (`code: "VALIDATION_ERROR"`, `field: "action"`, `"Unsupported verification action 'invalid-action'."`). |
| **`TC-050` & `TC-051`** *(Test Data Alignment)* | `POST /api/v1/inventory/adjustments` (`TC-050`) followed by `/approve` (`TC-051`) | `201 Created` (`TC-050`), then `422` (`TC-051` negative stock guard) | **`422`** on `TC-050`, cascading **`404`** on `TC-051` | Test payload sent `"reason": "Test underflow"` instead of a valid `AdjustmentReason` Literal enum member; `badAdjId` remained empty so `TC-051` hit `404`. | Updated `TC-050` request body in `build_phase2_postman.py` to `"reason": "OTHER", "notes": "Test underflow"` and regenerated the collection. | `TC-050` → **`201 Created`** (`id: adj-...`); `TC-051` → **`422 Unprocessable Entity`** (`"Adjustment would result in negative tank stock."`). |
| **Clean-up** *(Code Quality)* | `BusinessValidationError` handler | Return HTTP `422` without Starlette deprecation warnings | Used `status.HTTP_422_UNPROCESSABLE_ENTITY` | Deprecated Starlette constant in `app/core/exceptions.py`. | Replaced constant with `422` in [`exceptions.py`](file:///c:/Users/windows10/Desktop/BUNKOS_PROTO/BunkOsVPD/backend/app/core/exceptions.py#L66). | Returns HTTP `422` cleanly. |

---

## 4. Execution Evidence

### 4.1 Newman Post-Fix Summary (`newman run`)
- **Command:** `newman run docs\phase2\BunkOS_VPD_Phase2.postman_collection.json -e docs\phase2\BunkOS_VPD_Local.postman_environment.json -r "cli,json"` (executed against isolated temporary SQLite Uvicorn at `http://127.0.0.1:8011/api/v1`)
- **Iterations:** `1` (`0` failed)
- **Requests:** `72` (`0` failed)
- **Test Scripts:** `72` (`0` failed)
- **Assertions:** `85` (`0` failed)
- **Total Run Duration:** `8.9s` (`8937 ms`)
- **Total Data Received:** `36.44 kB (approx)`
- **Response Time:** `43ms` average (`min: 6ms`, `max: 288ms`, `s.d.: 56ms`)
- **Exit Code:** `0`

### 4.2 Pytest Post-Fix Summary (`pytest -v`)
- **Command:** `.\.venv\Scripts\pytest.exe -v`
- **Collected:** `8 items` in [`test_api_integration.py`](file:///c:/Users/windows10/Desktop/BUNKOS_PROTO/BunkOsVPD/backend/tests/test_api_integration.py)
- **Results:**
  1. `test_health_and_swagger_docs` — **PASSED**
  2. `test_auth_all_roles_refresh_and_failures` — **PASSED**
  3. `test_multi_tenant_isolation_and_rbac` — **PASSED**
  4. `test_control_plane_and_zones_crud` — **PASSED**
  5. `test_stations_dispensers_tanks_suppliers_users_crud` — **PASSED** *(includes `capacity: 0` `422` regression test)*
  6. `test_forecourt_shift_meter_dispensing_reconciliation_workflow` — **PASSED**
  7. `test_inventory_receipts_dips_lubricants_credit_compliance_maintenance_reports_and_feedback` — **PASSED**
  8. `test_compliance_maintenance_variances_notifications_settings_and_detail_routes` — **PASSED** *(includes `invalid-action` `422` regression checks for maintenance, audits, variances, and verification queue)*
- **Summary:** `8 passed, 1 warning in 8.45s` (existing `httpx` / `starlette.testclient` `StarletteDeprecationWarning`)
- **Exit Code:** `0`

---

## 5. Phase 2 Artifacts & Postman Usage Notes

### Deliverable Files
- [`BunkOS_VPD_Phase2.postman_collection.json`](file:///c:/Users/windows10/Desktop/BUNKOS_PROTO/BunkOsVPD/backend/docs/phase2/BunkOS_VPD_Phase2.postman_collection.json) — Importable Postman Collection v2.1 (`72` requests, `85` assertions, automated variable chaining for tokens and created IDs).
- [`BunkOS_VPD_Local.postman_environment.json`](file:///c:/Users/windows10/Desktop/BUNKOS_PROTO/BunkOsVPD/backend/docs/phase2/BunkOS_VPD_Local.postman_environment.json) — Postman Environment pre-configured with `baseUrl = http://127.0.0.1:8011/api/v1` for reproducible isolated Newman runs.
- [`API_Test_Cases.md`](file:///c:/Users/windows10/Desktop/BUNKOS_PROTO/BunkOsVPD/backend/docs/phase2/API_Test_Cases.md) — Full `TC-001`–`TC-072` test case catalog.
- [`Phase_2_API_Testing_Report.md`](file:///c:/Users/windows10/Desktop/BUNKOS_PROTO/BunkOsVPD/backend/docs/phase2/Phase_2_API_Testing_Report.md) — This report.

### Running Manually in Postman Desktop
If importing the collection and environment into Postman Desktop to test your regular local dev server on port `8000`, change `baseUrl` in the imported Postman environment from `http://127.0.0.1:8011/api/v1` to `http://127.0.0.1:8000/api/v1` (or `http://localhost:8000/api/v1`) and run the folders in order from top to bottom so tokens (`TC-004`–`TC-008`) and chained IDs populate automatically.
