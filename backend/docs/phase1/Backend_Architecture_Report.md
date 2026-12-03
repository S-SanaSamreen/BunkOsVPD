# Backend Architecture Report (Phase 1)

Code-verified inspection of the **BUNKOS VPD FastAPI Backend** located at `backend/`. No backend or frontend source files were modified during this inspection.

---

## 1. Folder Structure

```text
backend/
├── app/
│   ├── main.py                        # FastAPI app factory, lifespan DB init/seed, CORS, root GET /
│   ├── core/
│   │   ├── config.py                  # Pydantic Settings (.env), DB URL normalization, CORS & Supabase flags
│   │   ├── database.py                # SQLAlchemy 2.x DeclarativeBase, QueuePool / NullPool / SQLite PRAGMA FK
│   │   ├── exceptions.py              # AppException hierarchy + validation handlers
│   │   ├── security.py                # PBKDF2-SHA256 hashing, local HS256 JWTs, Supabase JWKS/HS256 verification
│   │   ├── seed.py                    # Non-destructive baseline bootstrap for development/test databases
│   │   └── supabase.py                # Lazy Supabase anon & service-role SDK clients
│   ├── middleware/
│   │   └── request_context.py         # X-Request-ID propagation & structured HTTP timing logs
│   ├── permissions/
│   │   └── rbac.py                    # HTTPBearer auth dependency, ROLE_PERMISSIONS, tenant & station isolation
│   ├── models/                        # 41 SQLAlchemy 2.x ORM tables across 4 files
│   │   ├── core.py                    # Organizations, Zones, Stations, Users, Subscriptions, Support, Platform Audit
│   │   ├── assets.py                  # FuelTypes, Dispensers, Nozzles, Tanks, Suppliers
│   │   ├── operations.py              # FuelPrices, Shifts, MeterReadings, Dispensing, Sales, Inventory, Receipts, Dips, Lubricants
│   │   └── governance.py              # Credit, Compliance, Maintenance, Audits, Variances, Verification, Notifications, Settings, Feedback, DailyWorkReportHistory
│   ├── schemas/                       # Pydantic v2 camelCase request/response contracts (136 OpenAPI component schemas)
│   │   ├── common.py
│   │   ├── auth.py
│   │   ├── core.py
│   │   ├── assets.py
│   │   ├── operations.py
│   │   └── governance.py
│   ├── services/                      # Business logic & DB orchestration (no separate repositories/ layer)
│   │   ├── auth_service.py
│   │   ├── control_service.py
│   │   ├── station_assets_service.py
│   │   ├── forecourt_ops_service.py
│   │   ├── stock_lube_service.py
│   │   ├── governance_service.py
│   │   └── dashboard_service.py
│   ├── api/v1/
│   │   ├── router.py                  # Master /api/v1 router + GET /api/v1/health
│   │   └── endpoints/                 # auth, control, stations_assets, forecourt_ops, stock_lubricants, governance
│   └── utils/
│       └── helpers.py                 # utc_now_iso, today_iso, round2
├── migrations/
│   ├── env.py                         # Alembic environment reading Settings.effective_database_url
│   ├── script.py.mako
│   ├── supabase_rls_policies.sql      # PostgreSQL RLS helper functions & tenant/station policies
│   └── versions/
│       └── 0001_initial_bunkos_schema.py
├── tests/
│   ├── conftest.py                    # Isolated SQLite temp DB + PRAGMA foreign_keys=ON + seed fixture
│   └── test_api_integration.py        # End-to-end API workflow & RBAC tests
├── alembic.ini
├── pytest.ini
├── requirements.txt
├── render.yaml
├── .env.example
└── bunkos_local.db                    # Local SQLite fallback DB created during dev runs
```

---

## 2. Core Runtime & Layering Inspection

1. **Application Entry Point (`app/main.py`)**:
   - `create_app()` instantiates `FastAPI` with OpenAPI URLs (`/docs`, `/redoc`, `/openapi.json`), mounts `RequestContextMiddleware` and `CORSMiddleware` (explicit origin list from `CORS_ORIGINS`, credentials enabled), calls `register_exception_handlers(app)`, includes `api_router` at `settings.API_V1_PREFIX` (`/api/v1`), and adds an excluded root `GET /` (`include_in_schema=False`).
   - Lifespan runs `Base.metadata.create_all(..., checkfirst=True)` and `seed_database_if_empty(db)` only when `APP_ENV in ("development", "test")`.
2. **Router Architecture (`app/api/v1/`)**:
   - `api_router` registers `GET /health` directly and mounts 6 tagged endpoint modules (`auth`, `control`, `stations_assets`, `forecourt_ops`, `stock_lubricants`, `governance`), totaling **183 OpenAPI operations** under `/api/v1` (**184** total routes including `GET /`).
3. **Service & Repository Pattern**:
   - Business logic, validation, state transitions, and SQLAlchemy queries live in **7 static-method service classes** (`AuthService`, `ControlService`, `StationAssetsService`, `ForecourtOpsService`, `StockAndLubricantService`, `GovernanceService`, `DashboardService`).
   - **Architectural Note**: There is **no separate `app/repositories/` directory**; ORM queries execute inside service methods directly via the request-scoped SQLAlchemy `Session` (`Depends(get_db)`).
4. **Authentication & RBAC (`app/core/security.py`, `app/permissions/rbac.py`)**:
   - `get_current_user` uses FastAPI `HTTPBearer(auto_error=False)` (with fallback header inspection) to extract Bearer JWTs.
   - `decode_and_verify_jwt` supports Supabase asymmetric JWKS (`RS256` / `ES256`), Supabase symmetric HS256 (`SUPABASE_JWT_SECRET`), and local FastAPI HS256 tokens (`LOCAL_JWT_SECRET`).
   - Enforces **6 roles** across **2 architectural planes**:
     - `CONTROL`: `SUPER_ADMIN`, `SUPPORT_AGENT`, `COMPLIANCE_AUDITOR`
     - `WEB`: `DEALER_OWNER`, `STATION_MANAGER`, `PUMP_OPERATOR`
   - Station/tenant isolation helpers: `require_plane(...)`, `require_roles(...)`, `require_permission(...)`, `get_allowed_station_ids(...)`, and `verify_station_access(...)`.
5. **Configuration & Environment Variables (`app/core/config.py`)**:
   - Reads `backend/.env`: `APP_NAME`, `APP_VERSION`, `APP_ENV`, `DEBUG`, `API_V1_PREFIX`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `DATABASE_URL`, `SUPABASE_DB_URL`, `AUTH_USE_SUPABASE`, `LOCAL_JWT_SECRET`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `REFRESH_TOKEN_EXPIRE_DAYS`, `CORS_ORIGINS`.
   - `normalize_db_url` rewrites `postgres://` and `postgresql://` to `postgresql+psycopg://`. When neither `SUPABASE_DB_URL` nor `DATABASE_URL` is set in dev/test, `effective_database_url` falls back to `backend/bunkos_local.db`. In `production`/`staging`, missing DB URLs raise `RuntimeError`.
6. **Exception Handling (`app/core/exceptions.py`)**:
   - Registers handlers for `AppException` (`UnauthorizedError` 401, `ForbiddenError` 403, `NotFoundError` 404, `ConflictError` 409, `BusinessValidationError` 422) and `RequestValidationError` (422).
   - **Gap Observed**: No catch-all handler wraps unhandled `ValueError` or `KeyError` (which can surface as `500` on invalid `{action}` path parameters).

---

## 3. Database Schema & Entity Relationships (`41` Tables)

All 41 SQLAlchemy models inherit from `Base` (`app/core/database.py`) and enforce multi-tenant organization scoping (`organization_id`) and station scoping (`station_id`):

- **Hierarchy Root**:
  - `organizations` (1) ──< `zones` (`organization_id`, `CASCADE`; `stations.zone_id` -> `zones.id`, `SET NULL`)
  - `organizations` (1) ──< `stations` (`organization_id`, `CASCADE`)
  - `organizations` (1) ──< `user_profiles` (`organization_id`, `SET NULL`) >──< `stations` via `user_station_assignments` (`user_id`, `station_id`, `CASCADE`)
- **Subscriptions & Platform Control**:
  - `subscription_plans` (1) ──< `organization_subscriptions` (`RESTRICT`) >── `organizations` (`CASCADE`)
  - `support_issues` -> `organizations` (`CASCADE`), `stations` (`SET NULL`)
  - `platform_audit_logs` -> `organizations` (`SET NULL`)
  - `platform_features` (standalone feature registry)
- **Station Assets**:
  - `fuel_types` (referenced `RESTRICT` by `fuel_nozzles.fuel_type_id`, `fuel_tanks.fuel_type_id`)
  - `stations` (1) ──< `fuel_dispensers` (1) ──< `fuel_nozzles`
  - `stations` (1) ──< `fuel_tanks`
  - `organizations` (1) ──< `fuel_suppliers`
- **Forecourt Operations**:
  - `stations` ──< `fuel_prices`, `fuel_price_revisions`, `shifts`
  - `shifts` ──< `meter_readings`, `fuel_dispensing_records`, `sale_records`, `payment_reconciliations`
- **Inventory, Receipts, Dips & Lubricants**:
  - `fuel_tanks` (1) ── (1) `fuel_inventories` (`tank_id` unique)
  - `fuel_tanks` (1) ──< `inventory_movements`, `inventory_adjustments`, `dip_readings`
  - `fuel_receipts` -> `fuel_suppliers` (`RESTRICT`), `fuel_tanks` (`RESTRICT`)
  - `organizations` ──< `lubricant_products`; `stations` ──< `lubricant_sales`
- **Governance, Credit & Reporting History**:
  - `credit_customers` (1) ──< `credit_transactions`, `credit_payments`
  - `compliance_documents`, `maintenance_records`, `audit_logs`, `reconciliation_records`, `attendant_verifications`, `notifications`, `daily_work_report_history`, `customer_submissions`, `user_settings`.

**Alembic Migration Note**: `0001_initial_bunkos_schema.py` executes `Base.metadata.create_all(..., checkfirst=True)` non-destructively and adds `organization_id` (plus `attachments` on `payment_reconciliations`) to the 5 pre-existing Supabase tables (`fuel_prices`, `fuel_price_revisions`, `shifts`, `meter_readings`, `payment_reconciliations`). `supabase_rls_policies.sql` enables PostgreSQL RLS and creates station/organization/public-QR policies.
