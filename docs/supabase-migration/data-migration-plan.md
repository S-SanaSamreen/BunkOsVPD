# BunkOS VPD — Data Migration Plan & Integrity Strategy

**Original Project:** `qjfpwurfbanidryqaubw`
**Destination Project:** `dfckuvttlrodlvsefvqt`
**Status:** Draft preflight plan (**NO live row counts inspected yet — BLOCKED pending manual SQL execution**)

---

## 1. Core Migration Principles

1. **Preserve all IDs verbatim:** Every table uses `TEXT` primary keys (`id`, `dealer_id`, `station_id`, `user_id`, composite `(organization_id, feature_key)`). No UUID/serial regeneration is allowed, because undeclared logical references, `TEXT[]` arrays (`users.station_ids`, `users.assigned_stations`, `shifts.attendant_ids`), polymorphic `inventory_movements.reference_id`, and `compliance_documents.previous_version_id` depend on exact ID preservation.
2. **Preserve all genuine business data:** Never assume a record is demo data merely because its ID or name matches `backend/schema.sql` seed data.
3. **No speculative deletions:** Migrate 100% of verified live rows unless individual records are positively identified and explicitly approved for exclusion by the project owner.
4. **Do NOT run `schema.sql` seed `INSERT` statements on the destination** when migrating live data — doing so risks injecting synthetic demo rows into empty/pruned tables or conflicting with real operational records.
5. **Preserve exact types:** `JSONB`, `TEXT[]`, `NUMERIC` (no floating-point rounding), and `TIMESTAMPTZ` (UTC ISO-8601).

---

## 2. Foreign-Key Dependency Graph & Migration Tiers

**Verified Result:** Zero circular foreign-key dependencies exist in `backend/schema.sql` (strict 3-tier DAG).

### Tier 0 — Root / Independent Tables (11 tables, no declared FKs)
Load in any order within Tier 0 (recommended logical order shown):
1. `fuel_types`
2. `organizations`
3. `subscription_plans`
4. `platform_features`
5. `stations` *(logical `dealer_id → organizations.id`)*
6. `users` *(logical `dealer_id → organizations.id`, `station_ids`/`assigned_stations` → `stations.id`)*
7. `suppliers` *(logical `dealer_id → organizations.id`)*
8. `lubricant_catalog`
9. `credit_customers` *(logical `dealer_id → organizations.id`)*
10. `organization_settings` *(logical `dealer_id → organizations.id`)*
11. `customer_submissions` *(logical `station_id → stations.id`)*

### Tier 1 — Direct Children of Tier 0 (19 tables)
Load after **all** Tier 0 tables succeed:
12. `tanks` → `stations(id)`
13. `dispensers` → `stations(id)`
14. `shifts` → `stations(id)`
15. `fuel_prices` → `stations(id)`
16. `fuel_price_revisions` → `stations(id)`
17. `daily_fuel_register` → `stations(id)`
18. `lubricant_sales` → `stations(id)` *(logical refs: `shift_id`, `attendant_id`, `product_id`)*
19. `variances` → `stations(id)` *(logical refs: `shift_id`, `attendant_id`, `source_reference_id`)*
20. `credit_transactions` → `credit_customers(id)`, `stations(id)` (nullable)
21. `credit_payments` → `credit_customers(id)`
22. `maintenance_records` → `stations(id)`
23. `compliance_documents` → `stations(id)` *(logical self-ref: `previous_version_id`)*
24. `audit_logs` → `stations(id)` (nullable)
25. `notifications` → `stations(id)` (nullable)
26. `station_settings` → `stations(id)`
27. `user_settings` → `users(id)`
28. `organization_subscriptions` → `organizations(id)`, `subscription_plans(id)`
29. `organization_feature_overrides` → `organizations(id)`
30. `support_issues` → `organizations(id)`

### Tier 2 — Children of Tier 1 / Tier 0 (10 tables)
Load after **all** Tier 1 tables succeed:
31. `nozzles` → `stations(id)`, `dispensers(id)`, `tanks(id)` (nullable)
32. `meter_readings` → `stations(id)`, `shifts(id)` *(logical refs: `dispenser_id`, `nozzle_id`, `recorded_by`)*
33. `fuel_dispensing_records` → `stations(id)`, `shifts(id)` *(logical refs: `meter_readings.id`)*
34. `payment_reconciliations` → `stations(id)`, `shifts(id)`
35. `dip_readings` → `stations(id)`, `tanks(id)`
36. `fuel_receipts` → `stations(id)`, `suppliers(id)`, `tanks(id)`
37. `fuel_inventory` → `stations(id)`, `tanks(id)` *(UNIQUE `tank_id` — import BEFORE live traffic so `stock_sync.py` does not synthesize 60% opening rows!)*
38. `inventory_movements` → `stations(id)`, `tanks(id)`
39. `inventory_adjustments` → `stations(id)`, `tanks(id)`
40. `attendant_verifications` → `stations(id)`, `shifts(id)`

*(Any additional live-only tables discovered via [manual-inspection-queries.sql](manual-inspection-queries.sql) must be inserted into the appropriate tier based on `pg_constraint` FK inspection.)*

---

## 3. Repository Seed Data Reference (108 Rows Across 34 Tables)

> **CRITICAL WARNING:** This table documents what `backend/schema.sql` lines 824–1044 **can** insert. It does **NOT** confirm what is in the live database (`NOT VERIFIED`), and **DOES NOT** mark live rows as safe to delete. Real data may share seeded parent IDs (`dealer-01`, `stn-01`, `usr-manager-01`, etc.).

| Table | Seed Rows in `schema.sql` | Classification Policy for Live DB |
|---|---:|---|
| `fuel_types` | 5 | Reference catalog — preserve |
| `stations` | 5 | Verify individually (`stn-01`..`stn-05` may be actively used!) |
| `users` | 6 | Verify individually (`password_hash`, `last_active_at`, real emails) |
| `tanks` | 7 | Verify individually — parents of real dips/receipts/inventory |
| `dispensers` | 3 | Verify individually |
| `nozzles` | 8 | Verify individually |
| `shifts` | 2 | Candidate seed only if exact match & no genuine children |
| `fuel_prices` | 3 | Preserve current operational rates |
| `suppliers` | 3 | Verify individually (`sup-01`..`sup-03` used by receipts) |
| `lubricant_catalog` | 5 | Reference catalog — preserve |
| `organizations` | 1 | `dealer-01` is hardcoded fallback in backend — **preserve if referenced** |
| `subscription_plans` | 3 | Reference catalog — preserve |
| `organization_settings` | 1 | Preserve if `dealer-01` exists |
| `station_settings` | 2 | Preserve if stations exist |
| `meter_readings` | 5 | Candidate seed pattern (`mr-01-*`) — verify live |
| `fuel_dispensing_records` | 3 | Candidate seed pattern (`fdr-01-*`) — verify live |
| `payment_reconciliations` | 1 | Candidate seed pattern (`pr-01`) — verify live |
| `lubricant_sales` | 4 | Candidate seed pattern (`lub-sale-seed-*`) — verify live |
| `dip_readings` | 3 | Candidate seed pattern (`dip-01-*`) — verify live |
| `fuel_receipts` | 2 | Candidate seed pattern (`fr-01-*`) — verify live |
| `inventory_movements` | 2 | Candidate seed pattern (`mov-seed-*`) — verify live |
| `attendant_verifications` | 3 | Candidate seed pattern (`ver-001`..`ver-003`) — verify live |
| `variances` | 2 | Candidate seed pattern (`var-001`..`var-002`) — verify live |
| `credit_customers` | 3 | Candidate seed pattern (`cust-01`..`cust-03`) — verify live |
| `credit_transactions` | 2 | Candidate seed pattern (`ctx-01`..`ctx-02`) — verify live |
| `credit_payments` | 1 | Candidate seed pattern (`cpy-01`) — verify live |
| `maintenance_records` | 3 | Candidate seed pattern (`maint-01`..`maint-03`) — verify live |
| `compliance_documents` | 3 | Candidate seed pattern (`doc-01`..`doc-03`) — verify live |
| `audit_logs` | 4 | Candidate seed pattern (`aud-seed-*`) — verify live |
| `notifications` | 3 | Candidate seed pattern (`notif-01`..`notif-03`) — verify live |
| `customer_submissions` | 2 | Candidate seed pattern (`sub-seed-*`) — verify live |
| `organization_subscriptions` | 1 | Candidate seed pattern (`osub-01`) — verify live |
| `platform_features` | 6 | Reference catalog — preserve |
| `support_issues` | 1 | Candidate seed pattern (`sup-tkt-01`) — verify live |
| `fuel_price_revisions`, `fuel_inventory`, `inventory_adjustments`, `daily_fuel_register`, `user_settings`, `organization_feature_overrides` | 0 | Any live rows in these 6 tables were created by **actual application usage** — preserve 100%! |

---

## 4. Pre-Migration & Post-Migration Integrity Checks

Execute using Section E queries in [manual-inspection-queries.sql](manual-inspection-queries.sql):

1. **Exact row count parity:** Compare `COUNT(*)` for every single table in `public` between Original and Destination (must match 100% if no exclusions approved).
2. **Duplicate checks:** Confirm uniqueness on non-PK unique columns (`users.email` case-insensitive check too! `users.py:141` uses `.ilike("email", email)` while `schema.sql` only enforces case-sensitive `UNIQUE(email)`).
3. **Orphaned logical references:**
   - `customer_submissions.station_id` not in `stations.id`
   - `lubricant_sales.shift_id` / `product_id` / `attendant_id`
   - `meter_readings.nozzle_id` / `dispenser_id`
   - `compliance_documents.previous_version_id`
   - `users.dealer_id` / `stations.dealer_id` not in `organizations.id`
   - `users.station_ids` / `users.assigned_stations` elements not in `stations.id`
4. **Financial & stock numeric parity (exact `NUMERIC` sums):**
   - `fuel_inventory`: `SUM(opening_stock)`, `SUM(fuel_received)`, `SUM(fuel_dispensed)`, `SUM(adjustments)`, `SUM(closing_stock)` AND check for rows where `opening_stock + fuel_received - fuel_dispensed + adjustments ≠ closing_stock` or `closing_stock < 0` or `closing_stock > tank_capacity`.
   - `payment_reconciliations`: `SUM(expected_amount)`, `SUM(recorded_amount)`, `SUM(variance)`.
   - `credit_customers`: `SUM(current_outstanding)`, `SUM(available_credit)`.
   - `credit_transactions` & `credit_payments`: `SUM(amount)`.
   - `fuel_receipts`: `SUM(received_quantity)`.
   - `lubricant_sales`: `SUM(total_amount)`.
5. **Auth sanity check (no secret exposure):**
   - Verify count of `users` with `password_hash LIKE 'pbkdf2_sha256$%'` vs non-matching hashes.
   - Verify count of users per `role` and `status` matches exactly.
6. **RPC verification on Destination:**
   - Verify `public.approve_inventory_adjustment(text, text, text)` exists with exact ACL (`service_role` execute only).

---

## 5. Recommended Export / Import Method (for Stage 2+)

Preferred order of reliability:
1. **`pg_dump` / `psql` (preferred):** Direct PostgreSQL logical dump/restore preserving exact `NUMERIC`, `JSONB`, `TEXT[]`, `TIMESTAMPTZ`, indexes, constraints, and functions. Dump `--schema-only` and `--data-only --disable-triggers` (or load in Tier 0 → 1 → 2 order) using `--no-owner --no-privileges` for `public` schema only. **Never dump `auth`, `storage`, `realtime`, or Supabase internal schemas.**
2. **Table-by-table CSV / COPY in Tier 0 → 1 → 2 order** if `pg_dump` is unavailable, validating `JSONB` and `TEXT[]` escaping carefully.

---

## 6. Cutover & Rollback Strategy

### Cutover
1. Verify Stage 1 exit criteria and destination emptiness.
2. Schedule brief low-traffic maintenance window; pause writes to Render API.
3. Run final read-only dump/delta from `qjfpwurfbanidryqaubw`.
4. Load into `dfckuvttlrodlvsefvqt` (schema → `inventory_approval.sql` → Tier 0 → Tier 1 → Tier 2 → verify RLS & grants).
5. Run Section 4 parity checks (100% match required before flipping traffic).
6. Update Render env vars (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`) → redeploy / restart `bunkos-api`.
7. Flush Redis cache keys (`fuel_prices:*`, `insights:dashboard:control`) if Redis is configured.
8. Update Vercel env vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) → redeploy frontend if changed.
9. Run smoke tests: `/`, `/health`, `/auth/login` for each active role, read dashboards, one controlled reversible verification on test data (or read-only checks if avoiding prod writes).

### Rollback
- Keep `qjfpwurfbanidryqaubw` untouched and **write-stopped** (or snapshot-preserved) for at least 7 days post-cutover.
- If a critical issue occurs during smoke testing **before** new production writes occur on `dfckuvttlrodlvsefvqt`, immediately revert Render's `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_ANON_KEY` back to `qjfpwurfbanidryqaubw` and redeploy.
- If new writes already occurred on `dfckuvttlrodlvsefvqt`, freeze writes and reconcile delta rows before switching back.
