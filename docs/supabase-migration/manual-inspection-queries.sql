-- =============================================================================
-- BunkOS VPD — Stage 1 Preflight Manual Read-Only Inspection Queries
-- =============================================================================
-- STRICTLY READ-ONLY: SELECT / WITH queries only.
-- Safe to run in Supabase SQL Editor against:
--   - ORIGINAL:    qjfpwurfbanidryqaubw (run Sections A through I)
--   - DESTINATION: dfckuvttlrodlvsefvqt (run Sections A, B, C, G, H)
--
-- SECURITY: Do NOT paste passwords, service keys, or raw user password_hash
--           values into reports or external chats.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- SECTION A: Public Tables & Estimated/Exact Row Counts
-- -----------------------------------------------------------------------------

-- A1. All base tables in public schema
SELECT
  schemaname,
  tablename,
  rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- A2. Exact row count generator (copy-paste the single generated query output to run)
--     This avoids any dynamic SQL / DO block mutation.
SELECT string_agg(
  format(
    'SELECT %L AS table_name, COUNT(*)::bigint AS row_count FROM %I.%I',
    table_name, table_schema, table_name
  ),
  ' UNION ALL '
  ORDER BY table_name
) || ' ORDER BY table_name;' AS copy_and_run_for_exact_counts
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE';


-- -----------------------------------------------------------------------------
-- SECTION B: Columns, Types, Nullability, Defaults & Constraints
-- -----------------------------------------------------------------------------

-- B1. Complete column definitions for all public tables
SELECT
  table_name,
  ordinal_position,
  column_name,
  data_type,
  udt_name,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
ORDER BY table_name, ordinal_position;

-- B2. All PK, FK, UNIQUE, CHECK constraints in public schema
SELECT
  tc.table_name,
  tc.constraint_name,
  tc.constraint_type,
  pg_get_constraintdef(c.oid) AS definition
FROM information_schema.table_constraints tc
JOIN pg_namespace n ON n.nspname = tc.table_schema
JOIN pg_class cl ON cl.relname = tc.table_name AND cl.relnamespace = n.oid
JOIN pg_constraint c ON c.conname = tc.constraint_name AND c.conrelid = cl.oid
WHERE tc.table_schema = 'public'
ORDER BY tc.table_name, tc.constraint_type, tc.constraint_name;

-- B3. All indexes in public schema (incl. PK/UNIQUE backing indexes)
SELECT
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;


-- -----------------------------------------------------------------------------
-- SECTION C: Functions, Triggers, Views, Types, Sequences & Migrations
-- -----------------------------------------------------------------------------

-- C1. Application-owned functions in public schema (full definitions)
SELECT
  n.nspname AS schema_name,
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS args,
  pg_get_function_result(p.oid) AS return_type,
  p.prosecdef AS security_definer,
  p.proconfig AS config_settings,
  pg_get_functiondef(p.oid) AS definition
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
ORDER BY p.proname;

-- C2. Function execute privileges (check approve_inventory_adjustment!)
SELECT
  routine_schema,
  routine_name,
  grantee,
  privilege_type
FROM information_schema.routine_privileges
WHERE routine_schema = 'public'
ORDER BY routine_name, grantee, privilege_type;

-- C3. Application-owned triggers in public schema
SELECT
  event_object_table AS table_name,
  trigger_name,
  event_manipulation,
  action_timing,
  action_statement
FROM information_schema.triggers
WHERE trigger_schema = 'public'
ORDER BY event_object_table, trigger_name;

-- C4. Views and materialized views in public schema
SELECT table_name AS view_name, 'VIEW' AS kind, view_definition AS definition
FROM information_schema.views
WHERE table_schema = 'public'
UNION ALL
SELECT matviewname AS view_name, 'MATERIALIZED VIEW' AS kind, definition
FROM pg_matviews
WHERE schemaname = 'public'
ORDER BY kind, view_name;

-- C5. Sequences in public schema
SELECT sequence_schema, sequence_name, data_type, start_value, last_value
FROM pg_sequences
WHERE schemaname = 'public'
ORDER BY sequence_name;

-- C6. Custom enums / composite types in public schema
SELECT
  t.typname AS type_name,
  t.typtype,
  string_agg(e.enumlabel, ', ' ORDER BY e.enumsortorder) AS enum_labels
FROM pg_type t
JOIN pg_namespace n ON n.oid = t.typnamespace
LEFT JOIN pg_enum e ON e.enumtypid = t.oid
WHERE n.nspname = 'public'
  AND t.typtype IN ('e', 'c')
GROUP BY t.typname, t.typtype
ORDER BY t.typname;

-- C7. Supabase migrations table (if present — skip if relation does not exist)
SELECT version, name
FROM supabase_migrations.schema_migrations
ORDER BY version;


-- -----------------------------------------------------------------------------
-- SECTION D: RLS Status, Policies & Table Grants
-- -----------------------------------------------------------------------------

-- D1. RLS enabled / forced status per public table
SELECT
  c.relname AS table_name,
  c.relrowsecurity AS rls_enabled,
  c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
ORDER BY c.relname;

-- D2. All RLS policies in public schema
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- D3. Table grants for anon / authenticated / service_role
SELECT
  table_name,
  grantee,
  string_agg(privilege_type, ', ' ORDER BY privilege_type) AS privileges
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND grantee IN ('anon', 'authenticated', 'service_role', 'PUBLIC')
GROUP BY table_name, grantee
ORDER BY table_name, grantee;


-- -----------------------------------------------------------------------------
-- SECTION E: Data Integrity, Logical Orphans & Financial/Stock Reconciliation
--            (Run on ORIGINAL project only)
-- -----------------------------------------------------------------------------

-- E1. Case-insensitive duplicate emails in users
SELECT lower(email) AS normalized_email, COUNT(*) AS cnt
FROM public.users
GROUP BY lower(email)
HAVING COUNT(*) > 1;

-- E2. Password hash format health check (NEVER prints actual hashes!)
SELECT
  CASE
    WHEN password_hash LIKE 'pbkdf2_sha256$bunkos_seed_salt_v1$%' THEN 'pbkdf2_sha256_static_seed_salt'
    WHEN password_hash LIKE 'pbkdf2_sha256$%' THEN 'pbkdf2_sha256_unique_salt'
    WHEN password_hash IS NULL OR password_hash = '' THEN 'missing_or_empty'
    ELSE 'unexpected_format'
  END AS hash_category,
  COUNT(*) AS user_count
FROM public.users
GROUP BY 1
ORDER BY 1;

-- E3. Users role & status summary (no PII)
SELECT role, plane, status, COUNT(*) AS user_count
FROM public.users
GROUP BY role, plane, status
ORDER BY role, status;

-- E4. Logical dealer_id values missing from organizations
SELECT 'stations' AS tbl, dealer_id, COUNT(*) AS cnt FROM public.stations WHERE dealer_id NOT IN (SELECT id FROM public.organizations) GROUP BY dealer_id
UNION ALL
SELECT 'users', dealer_id, COUNT(*) FROM public.users WHERE dealer_id NOT IN (SELECT id FROM public.organizations) GROUP BY dealer_id
UNION ALL
SELECT 'suppliers', dealer_id, COUNT(*) FROM public.suppliers WHERE dealer_id NOT IN (SELECT id FROM public.organizations) GROUP BY dealer_id
UNION ALL
SELECT 'credit_customers', dealer_id, COUNT(*) FROM public.credit_customers WHERE dealer_id NOT IN (SELECT id FROM public.organizations) GROUP BY dealer_id
UNION ALL
SELECT 'maintenance_records', dealer_id, COUNT(*) FROM public.maintenance_records WHERE dealer_id NOT IN (SELECT id FROM public.organizations) GROUP BY dealer_id
UNION ALL
SELECT 'compliance_documents', dealer_id, COUNT(*) FROM public.compliance_documents WHERE dealer_id NOT IN (SELECT id FROM public.organizations) GROUP BY dealer_id
UNION ALL
SELECT 'audit_logs', dealer_id, COUNT(*) FROM public.audit_logs WHERE dealer_id NOT IN (SELECT id FROM public.organizations) GROUP BY dealer_id
UNION ALL
SELECT 'organization_settings', dealer_id, COUNT(*) FROM public.organization_settings WHERE dealer_id NOT IN (SELECT id FROM public.organizations) GROUP BY dealer_id;

-- E5. Orphaned station_id in customer_submissions (no declared FK)
SELECT station_id, COUNT(*) AS orphan_count
FROM public.customer_submissions
WHERE station_id NOT IN (SELECT id FROM public.stations)
GROUP BY station_id;

-- E6. Orphaned logical refs in lubricant_sales & meter_readings
SELECT 'lubricant_sales.shift_id' AS check_name, COUNT(*) AS orphan_count
FROM public.lubricant_sales WHERE shift_id NOT IN (SELECT id FROM public.shifts)
UNION ALL
SELECT 'lubricant_sales.product_id', COUNT(*)
FROM public.lubricant_sales WHERE product_id NOT IN (SELECT id FROM public.lubricant_catalog)
UNION ALL
SELECT 'meter_readings.nozzle_id', COUNT(*)
FROM public.meter_readings WHERE nozzle_id NOT IN (SELECT id FROM public.nozzles)
UNION ALL
SELECT 'meter_readings.dispenser_id', COUNT(*)
FROM public.meter_readings WHERE dispenser_id NOT IN (SELECT id FROM public.dispensers)
UNION ALL
SELECT 'compliance_documents.previous_version_id', COUNT(*)
FROM public.compliance_documents
WHERE previous_version_id IS NOT NULL
  AND previous_version_id NOT IN (SELECT id FROM public.compliance_documents);

-- E7. Tank & fuel_inventory ledger consistency + bounds check
SELECT
  i.id,
  i.station_id,
  i.tank_id,
  i.opening_stock,
  i.fuel_received,
  i.fuel_dispensed,
  i.adjustments,
  i.closing_stock AS stored_closing,
  (i.opening_stock + i.fuel_received - i.fuel_dispensed + i.adjustments) AS calc_closing,
  i.tank_capacity AS inv_capacity,
  t.capacity AS tank_capacity,
  (i.closing_stock <> (i.opening_stock + i.fuel_received - i.fuel_dispensed + i.adjustments)) AS ledger_mismatch,
  (i.closing_stock < 0 OR i.closing_stock > t.capacity) AS out_of_bounds,
  (i.tank_capacity <> t.capacity) AS capacity_mismatch,
  (i.fuel_type IS DISTINCT FROM t.fuel_type) AS fuel_type_mismatch
FROM public.fuel_inventory i
LEFT JOIN public.tanks t ON t.id = i.tank_id
ORDER BY i.station_id, i.tank_id;

-- E8. Financial & quantity checksum totals (capture baseline for post-migration parity)
SELECT 'fuel_inventory_closing_sum' AS metric, COALESCE(SUM(closing_stock), 0) AS total FROM public.fuel_inventory
UNION ALL SELECT 'fuel_receipts_received_sum', COALESCE(SUM(received_quantity), 0) FROM public.fuel_receipts
UNION ALL SELECT 'payment_reconciliations_expected_sum', COALESCE(SUM(expected_amount), 0) FROM public.payment_reconciliations
UNION ALL SELECT 'payment_reconciliations_recorded_sum', COALESCE(SUM(recorded_amount), 0) FROM public.payment_reconciliations
UNION ALL SELECT 'credit_customers_outstanding_sum', COALESCE(SUM(current_outstanding), 0) FROM public.credit_customers
UNION ALL SELECT 'credit_transactions_amount_sum', COALESCE(SUM(amount), 0) FROM public.credit_transactions
UNION ALL SELECT 'credit_payments_amount_sum', COALESCE(SUM(amount), 0) FROM public.credit_payments
UNION ALL SELECT 'lubricant_sales_amount_sum', COALESCE(SUM(total_amount), 0) FROM public.lubricant_sales;


-- -----------------------------------------------------------------------------
-- SECTION F: Seed vs. Post-Seed Operational Data Signals (Read-Only Triage)
--            (Do NOT treat matches as auto-deletable demo data!)
-- -----------------------------------------------------------------------------

-- F1. Activity timestamps & ID patterns by table
SELECT 'stations' AS tbl,
       COUNT(*) AS total,
       COUNT(*) FILTER (WHERE id IN ('stn-01','stn-02','stn-03','stn-04','stn-05')) AS matches_seed_id,
       MIN(created_at) AS earliest,
       MAX(updated_at) AS latest
FROM public.stations
UNION ALL
SELECT 'users',
       COUNT(*),
       COUNT(*) FILTER (WHERE id IN ('usr-dealer-01','usr-manager-01','usr-attendant-01','usr-admin-01','usr-mgr-02','usr-op-02')),
       MIN(created_at),
       MAX(updated_at)
FROM public.users
UNION ALL
SELECT 'shifts',
       COUNT(*),
       COUNT(*) FILTER (WHERE id IN ('sh-01','sh-02')),
       MIN(created_at),
       MAX(updated_at)
FROM public.shifts
UNION ALL
SELECT 'fuel_receipts',
       COUNT(*),
       COUNT(*) FILTER (WHERE id IN ('fr-01-01','fr-01-02')),
       MIN(created_at),
       MAX(updated_at)
FROM public.fuel_receipts
UNION ALL
SELECT 'dip_readings',
       COUNT(*),
       COUNT(*) FILTER (WHERE id IN ('dip-01-01','dip-01-02','dip-01-03')),
       MIN(created_at),
       MAX(updated_at)
FROM public.dip_readings
UNION ALL
SELECT 'lubricant_sales',
       COUNT(*),
       COUNT(*) FILTER (WHERE id LIKE 'lub-sale-seed-%'),
       MIN(created_at),
       MAX(updated_at)
FROM public.lubricant_sales
UNION ALL
SELECT 'audit_logs',
       COUNT(*),
       COUNT(*) FILTER (WHERE id LIKE 'aud-seed-%'),
       MIN(performed_at),
       MAX(performed_at)
FROM public.audit_logs
UNION ALL
SELECT 'customer_submissions',
       COUNT(*),
       COUNT(*) FILTER (WHERE id LIKE 'sub-seed-%'),
       MIN(submitted_at),
       MAX(submitted_at)
FROM public.customer_submissions;

-- F2. Inspect non-seed-ID stations/orgs counts (no PII)
SELECT id, code, dealer_id, status, operating_status, created_at, updated_at
FROM public.stations
ORDER BY created_at;


-- -----------------------------------------------------------------------------
-- SECTION G: Extensions & Non-Public Schema Presence
-- -----------------------------------------------------------------------------

-- G1. Installed PostgreSQL extensions
SELECT extname, extversion, n.nspname AS schema_name
FROM pg_extension e
JOIN pg_namespace n ON n.oid = e.extnamespace
ORDER BY extname;

-- G2. PostgreSQL server version
SELECT version();

-- G3. Check non-managed / extra schemas (if any)
SELECT schema_name
FROM information_schema.schemata
WHERE schema_name NOT LIKE 'pg_%'
  AND schema_name <> 'information_schema'
ORDER BY schema_name;


-- -----------------------------------------------------------------------------
-- SECTION H: Storage Buckets, Objects & Policies
-- -----------------------------------------------------------------------------

-- H1. Storage buckets
SELECT id, name, public, file_size_limit, allowed_mime_types, created_at
FROM storage.buckets
ORDER BY name;

-- H2. Object counts per bucket
SELECT bucket_id, COUNT(*) AS object_count
FROM storage.objects
GROUP BY bucket_id
ORDER BY bucket_id;

-- H3. Storage RLS policies
SELECT tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'storage'
ORDER BY tablename, policyname;


-- -----------------------------------------------------------------------------
-- SECTION I: Check Supabase Auth Users (Confirm Unused — Expect 0 or Admin Only)
-- -----------------------------------------------------------------------------
SELECT COUNT(*) AS supabase_auth_users_count
FROM auth.users;
