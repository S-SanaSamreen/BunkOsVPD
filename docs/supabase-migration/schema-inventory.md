# BunkOS VPD — Schema & Database Object Inventory

**Source of Truth (Current State):** Repository SQL files (`backend/schema.sql`, `backend/inventory_approval.sql`, `backend/reconcile_inventory.sql`) + all 26 FastAPI routers + `backend/stock_sync.py`.
**Verification Level:** **VERIFIED (repository SQL & code)** | **NOT VERIFIED (live Supabase projects `qjfpwurfbanidryqaubw` & `dfckuvttlrodlvsefvqt`)**

> **Note:** `backend/schema.sql` header comment line 3 states *"Covers all 33 core tables"*, which is **outdated**. The file defines **40 tables**, enables RLS on all **40**, and every single one of those **40** tables is actively referenced by the FastAPI backend.

---

## 1. Complete Table Inventory (40 Public Tables)

| # | Table Name | Domain | Cols | Primary Key | Non-PK Unique Constraints | Declared Foreign Keys | RLS in SQL | Backend Usage |
|---:|---|---|---:|---|---|---|:-:|---|
| 1 | `fuel_types` | Master | 4 | `(id)` | `(code)` | — | Enabled | `dispensers`, `fuel_dispensing`, `tanks` |
| 2 | `stations` | Master | 19 | `(id)` | `(code)` | — | Enabled | `auth_utils`, `auth`, `control`, `dispensers`, `insights`, `settings`, `stations`, `submissions`, `tanks` |
| 3 | `users` | Master/Auth | 17 | `(id)` | `(email)` | — | Enabled | `auth_utils`, `auth`, `control`, `insights`, `settings`, `users` |
| 4 | `tanks` | Master | 10 | `(id)` | `(station_id, tank_number)` | `station_id → stations(id) ON DELETE CASCADE` | Enabled | `dip_readings`, `dispensers`, `fuel_receipts`, `insights`, `inventory`, `stations`, `tanks`, `stock_sync` |
| 5 | `dispensers` | Master | 9 | `(id)` | `(station_id, dispenser_number)` | `station_id → stations(id) ON DELETE CASCADE` | Enabled | `dispensers`, `insights`, `stations`, `stock_sync` |
| 6 | `nozzles` | Master | 9 | `(id)` | `(dispenser_id, nozzle_number)` | `station_id → stations(id) ON DELETE CASCADE`; `dispenser_id → dispensers(id) ON DELETE CASCADE`; `tank_id → tanks(id) ON DELETE SET NULL` | Enabled | `dispensers`, `insights`, `reconciliations`, `stations`, `stock_sync` |
| 7 | `shifts` | Operations | 18 | `(id)` | — | `station_id → stations(id) ON DELETE CASCADE` | Enabled | `insights`, `meter_readings`, `reconciliations`, `shifts`, `stock_sync` |
| 8 | `meter_readings` | Operations | 17 | `(id)` | — | `station_id → stations(id) ON DELETE CASCADE`; `shift_id → shifts(id) ON DELETE CASCADE` | Enabled | `insights`, `meter_readings`, `reconciliations`, `shifts`, `stock_sync` |
| 9 | `fuel_dispensing_records` | Operations | 25 | `(id)` | — | `station_id → stations(id) ON DELETE CASCADE`; `shift_id → shifts(id) ON DELETE CASCADE` | Enabled | `fuel_dispensing`, `insights`, `reconciliations` |
| 10 | `payment_reconciliations` | Operations | 16 | `(id)` | — | `station_id → stations(id) ON DELETE CASCADE`; `shift_id → shifts(id) ON DELETE CASCADE` | Enabled | `insights`, `reconciliations` |
| 11 | `fuel_prices` | Pricing | 12 | `(id)` | — | `station_id → stations(id) ON DELETE CASCADE` | Enabled | `fuel_prices`, `reconciliations` |
| 12 | `fuel_price_revisions` | Pricing | 13 | `(id)` | — | `station_id → stations(id) ON DELETE CASCADE` | Enabled | `fuel_prices` |
| 13 | `dip_readings` | Inventory | 23 | `(id)` | — | `station_id → stations(id) ON DELETE CASCADE`; `tank_id → tanks(id) ON DELETE CASCADE` | Enabled | `dip_readings`, `insights`, `stock_sync` |
| 14 | `suppliers` | Inventory | 14 | `(id)` | `(code)` | — | Enabled | `fuel_receipts`, `suppliers` |
| 15 | `fuel_receipts` | Inventory | 26 | `(id)` | — | `station_id → stations(id) ON DELETE CASCADE`; `supplier_id → suppliers(id)`; `receiving_tank_id → tanks(id)` | Enabled | `fuel_receipts`, `insights`, `stock_sync` |
| 16 | `fuel_inventory` | Inventory | 16 | `(id)` | `(tank_id)` | `station_id → stations(id) ON DELETE CASCADE`; `tank_id → tanks(id) ON DELETE CASCADE` | Enabled | `dip_readings`, `insights`, `inventory`, `shifts`, `stock_sync` |
| 17 | `inventory_movements` | Inventory | 15 | `(id)` | — | `station_id → stations(id) ON DELETE CASCADE`; `tank_id → tanks(id) ON DELETE CASCADE` | Enabled | `inventory`, `shifts`, `stock_sync` |
| 18 | `inventory_adjustments` | Inventory | 14 | `(id)` | — | `station_id → stations(id) ON DELETE CASCADE`; `tank_id → tanks(id) ON DELETE CASCADE` | Enabled | `inventory` (incl. RPC) |
| 19 | `daily_fuel_register` | Inventory | 20 | `(id)` | `(station_id, fuel_type_code, register_date)` | `station_id → stations(id) ON DELETE CASCADE` | Enabled | `stock_sync` (via `inventory`) |
| 20 | `lubricant_catalog` | Lubricants | 11 | `(id)` | `(name)` | — | Enabled | `lubricants` |
| 21 | `lubricant_sales` | Lubricants | 32 | `(id)` | — | `station_id → stations(id) ON DELETE CASCADE` | Enabled | `insights`, `lubricants`, `reconciliations` |
| 22 | `customer_submissions` | QR/Feedback | 9 | `(id)` | — | — | Enabled | `submissions` |
| 23 | `variances` | Governance | 17 | `(id)` | — | `station_id → stations(id) ON DELETE CASCADE` | Enabled | `audits`, `insights`, `variances` |
| 24 | `attendant_verifications` | Governance | 14 | `(id)` | — | `station_id → stations(id) ON DELETE CASCADE`; `shift_id → shifts(id) ON DELETE CASCADE` | Enabled | `verifications` |
| 25 | `credit_customers` | Credit | 18 | `(id)` | `(customer_code)` | — | Enabled | `credit`, `insights` |
| 26 | `credit_transactions` | Credit | 16 | `(id)` | `(transaction_number)` | `station_id → stations(id) ON DELETE SET NULL`; `customer_id → credit_customers(id) ON DELETE CASCADE` | Enabled | `credit` |
| 27 | `credit_payments` | Credit | 11 | `(id)` | `(payment_number)` | `customer_id → credit_customers(id) ON DELETE CASCADE` | Enabled | `credit` |
| 28 | `maintenance_records` | Admin | 23 | `(id)` | — | `station_id → stations(id) ON DELETE CASCADE` | Enabled | `insights`, `maintenance` |
| 29 | `compliance_documents` | Admin | 19 | `(id)` | — | `station_id → stations(id) ON DELETE CASCADE` | Enabled | `compliance`, `insights` |
| 30 | `audit_logs` | Governance | 11 | `(id)` | — | `station_id → stations(id) ON DELETE SET NULL` | Enabled | `audits`, `control`, `insights` |
| 31 | `notifications` | Alerts | 11 | `(id)` | — | `station_id → stations(id) ON DELETE CASCADE` | Enabled | `insights`, `notifications` |
| 32 | `organization_settings` | Settings | 8 | `(dealer_id)` | — | — | Enabled | `settings` |
| 33 | `station_settings` | Settings | 8 | `(station_id)` | — | `station_id → stations(id) ON DELETE CASCADE` | Enabled | `settings` |
| 34 | `user_settings` | Settings | 9 | `(user_id)` | — | `user_id → users(id) ON DELETE CASCADE` | Enabled | `settings` |
| 35 | `organizations` | Control | 21 | `(id)` | — | — | Enabled | `control`, `insights`, `settings` |
| 36 | `subscription_plans` | Control | 11 | `(id)` | `(code)` | — | Enabled | `control` |
| 37 | `organization_subscriptions` | Control | 15 | `(id)` | — | `organization_id → organizations(id) ON DELETE CASCADE`; `plan_id → subscription_plans(id)` | Enabled | `control`, `insights` |
| 38 | `platform_features` | Control | 9 | `(id)` | `(key)` | — | Enabled | `control` |
| 39 | `organization_feature_overrides` | Control | 5 | `(organization_id, feature_key)` | — | `organization_id → organizations(id) ON DELETE CASCADE` | Enabled | `control` |
| 40 | `support_issues` | Control | 16 | `(id)` | — | `organization_id → organizations(id) ON DELETE CASCADE` | Enabled | `control`, `insights` |

### Notable Schema Observations
- **All Primary Keys are `TEXT`** (39 single-column PKs: 36 `id` + `dealer_id` + `station_id` + `user_id`; plus 1 composite PK `(organization_id, feature_key)`). **Zero `SERIAL` / `IDENTITY` / PostgreSQL sequences** exist in `backend/schema.sql`.
- **Upsert Conflict Targets Used by Backend — VERIFIED:**
  - `organization_feature_overrides` → `on_conflict="organization_id,feature_key"` (`backend/routers/control.py:575`) — matches PK.
  - `user_settings` → `on_conflict="user_id"` (`backend/routers/settings.py:103`) — matches PK.
  - `organization_settings` → `on_conflict="dealer_id"` (`backend/routers/settings.py:156`) — matches PK.
  - `station_settings` → `on_conflict="station_id"` (`backend/routers/settings.py:205`) — matches PK.
- **No Check Constraints** declared in `backend/schema.sql`.
- **Incremental `ALTER TABLE` statements** (`backend/schema.sql:379-382`):
  - `nozzles.tank_id` (`TEXT REFERENCES tanks(id) ON DELETE SET NULL`)
  - `meter_readings.pump_testing_litres` (`NUMERIC NOT NULL DEFAULT 0`)
  - `fuel_dispensing_records.pump_testing_litres` (`NUMERIC NOT NULL DEFAULT 0`)
  - `fuel_dispensing_records.actual_dispensed_quantity` (`NUMERIC`)
  - All 4 are already present in their `CREATE TABLE` definitions in `schema.sql`.

---

## 2. Undeclared (Logical) Relationships

These columns function as foreign keys or references in application logic without database-level `REFERENCES` constraints:

| Source Table & Column(s) | Logical Target | Risk on Migration / Cleanup |
|---|---|---|
| `stations.dealer_id`, `users.dealer_id`, `suppliers.dealer_id`, `credit_customers.dealer_id`, `credit_transactions.dealer_id`, `credit_payments.dealer_id`, `maintenance_records.dealer_id`, `compliance_documents.dealer_id`, `audit_logs.dealer_id`, `organization_settings.dealer_id` | `organizations.id` | Orphaned tenant IDs possible if `organizations` rows differ from `dealer_id` values |
| `users.station_ids`, `users.assigned_stations` (`TEXT[]`) | `stations.id` | Stale station IDs break station scoping/display |
| `shifts.manager_id`, `shifts.attendant_ids` (`TEXT[]`) | `users.id` | Broken attendant/manager references |
| `meter_readings.{dispenser_id, nozzle_id, recorded_by, verified_by}` | `dispensers.id`, `nozzles.id`, `users.id` | Orphaned readings if master IDs change |
| `fuel_dispensing_records.{dispenser_id, nozzle_id, opening_meter_reading_id, closing_meter_reading_id, recorded_by, reviewed_by}` | `dispensers.id`, `nozzles.id`, `meter_readings.id`, `users.id` | Broken audit chain |
| `lubricant_sales.{shift_id, attendant_id, product_id, verified_by}` | `shifts.id`, `users.id`, `lubricant_catalog.id` | Orphaned lubricant sales |
| `customer_submissions.station_id` | `stations.id` | No FK constraint; validated only at API insert time (`submissions.py:64`) |
| `inventory_movements.(reference_type, reference_id)` | Polymorphic: `fuel_receipts.id`, `shifts.id`, `inventory_adjustments.id`, or `shift_id:nozzle_id` | Must preserve referenced IDs verbatim |
| `compliance_documents.previous_version_id` | `compliance_documents.id` (self-ref) | Version chain breaks if IDs change (`compliance.py:142-156`) |
| `variances.{source_reference_id, shift_id, attendant_id}` | Polymorphic + `shifts.id` + `users.id` | Preserve IDs verbatim |
| `attendant_verifications.{attendant_id, reference_id}` | `users.id` + polymorphic | Preserve IDs verbatim |
| `maintenance_records.{asset_id, reported_by, assigned_to, verified_by}` | Polymorphic asset + `users.id` | Preserve IDs verbatim |
| `support_issues.station_id` | `stations.id` | Nullable, no FK |
| `organization_feature_overrides.feature_key` | `platform_features.key` | Logical key ref, no FK |

---

## 3. Declared Secondary Indexes (19 Total)

All in `backend/schema.sql:799-817`:

1. `idx_tanks_station` on `tanks(station_id)`
2. `idx_dispensers_station` on `dispensers(station_id)`
3. `idx_nozzles_dispenser` on `nozzles(dispenser_id)`
4. `idx_shifts_station_date` on `shifts(station_id, shift_date)`
5. `idx_meter_readings_shift` on `meter_readings(shift_id, reading_type)`
6. `idx_dispensing_shift` on `fuel_dispensing_records(shift_id)`
7. `idx_reconciliations_shift` on `payment_reconciliations(shift_id)`
8. `idx_dip_readings_station_date` on `dip_readings(station_id, reading_date)`
9. `idx_daily_fuel_register_station_date` on `daily_fuel_register(station_id, register_date DESC)`
10. `idx_fuel_receipts_station` on `fuel_receipts(station_id)`
11. `idx_inventory_movements_tank` on `inventory_movements(tank_id)`
12. `idx_lubricant_sales_station_date` on `lubricant_sales(station_id, sale_date)`
13. `idx_variances_station_status` on `variances(station_id, status)`
14. `idx_credit_tx_customer` on `credit_transactions(customer_id)`
15. `idx_maintenance_station_status` on `maintenance_records(station_id, status)`
16. `idx_compliance_station` on `compliance_documents(station_id)`
17. `idx_audit_logs_dealer_time` on `audit_logs(dealer_id, performed_at DESC)`
18. `idx_notifications_station_status` on `notifications(station_id, status)`
19. `idx_support_issues_org` on `support_issues(organization_id, status)`

---

## 4. SQL Functions, Triggers & Operational Scripts

| File | Object / Purpose | Migration Action |
|---|---|---|
| `backend/inventory_approval.sql` | `public.approve_inventory_adjustment(request_id text, reviewer text, review_note text) RETURNS SETOF public.inventory_adjustments` — `LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp`. Locks `inventory_adjustments`, `tanks` (`FOR SHARE`), and `fuel_inventory` (`FOR UPDATE`), validates capacity & fuel type & bounds (`0..capacity`), updates `fuel_inventory`, inserts `inventory_movements` row (`id = 'mov-adj-' \|\| a.id`), marks adjustment `Approved`. Revokes from `PUBLIC, anon, authenticated`; grants `EXECUTE` to `service_role`. | **MUST APPLY** on destination after schema DDL and before traffic cutover. |
| `backend/reconcile_inventory.sql` | Interactive `psql` audit/correction script (`\set station`, optional `\set dip`, `\set reviewer`). Inserts adjustment and calls `approve_inventory_adjustment`. | **DO NOT RUN** during migration. Keep as operational runbook script. |
| `backend/test_inventory_approval.sql` | Disposable test script guarded by `current_database() <> 'bunkos_inventory_test'`. | **DO NOT RUN** on either Supabase project. |

---

## 5. Supabase-Managed vs. Application-Owned Objects

| Category | Schemas / Objects | Migrate? |
|---|---|---|
| **Supabase-Managed (Platform)** | `auth`, `storage` (schema & system tables), `realtime`, `supabase_migrations`, `supabase_functions`, `extensions`, `pgsodium`, `vault`, `graphql`, `graphql_public`, `net`, `cron`, `pgbouncer`, built-in roles (`anon`, `authenticated`, `service_role`, `supabase_admin`, etc.) | **NO — NEVER blindly recreate.** |
| **Application-Owned** | `public` tables (40 in repo + any live-only tables), `public` indexes (19 in repo + any live-only), `public.approve_inventory_adjustment`, any live-only `public` functions/triggers/views/enums/policies, and any custom `storage.buckets` if discovered | **YES — migrate explicitly after live inspection.** |

---

## 6. Live Database Verification Checklist (NOT VERIFIED)

To finalize this inventory against both `qjfpwurfbanidryqaubw` and `dfckuvttlrodlvsefvqt`, run [manual-inspection-queries.sql](manual-inspection-queries.sql) and check:
- [ ] Exact list of `public` tables vs the 40 tables above (any extra or missing tables?)
- [ ] Exact column names, data types, nullability, defaults (any live drift vs `schema.sql`?)
- [ ] Live PKs, FKs, UNIQUEs, CHECKs, indexes
- [ ] Live `pg_proc` definition and ACL grants for `public.approve_inventory_adjustment` (and any other `public` functions)
- [ ] Live `public` triggers, views, materialized views, enums, sequences
- [ ] Live RLS enabled flags and `pg_policies`
- [ ] Installed `pg_extension` versions (compare original vs destination)
- [ ] Live `storage.buckets` and `storage.objects` counts
