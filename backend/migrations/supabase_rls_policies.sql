-- ============================================================================
-- BunkOS VPD — Multi-Tenant Supabase Row-Level Security (RLS) Policies
-- Apply in Supabase SQL Editor after running Alembic schema migration.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.bunkos_current_user_id()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT id FROM public.user_profiles
  WHERE auth_user_id = auth.uid()::text
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.bunkos_current_org_id()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT organization_id FROM public.user_profiles
  WHERE auth_user_id = auth.uid()::text
    AND status = 'Active'
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.bunkos_current_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT role FROM public.user_profiles
  WHERE auth_user_id = auth.uid()::text
    AND status = 'Active'
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.bunkos_is_control_plane()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT COALESCE(
    public.bunkos_current_role() IN ('SUPER_ADMIN', 'SUPPORT_AGENT', 'COMPLIANCE_AUDITOR'),
    false
  );
$$;

CREATE OR REPLACE FUNCTION public.bunkos_has_station_access(target_station_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT
    public.bunkos_is_control_plane()
    OR (
      public.bunkos_current_role() = 'DEALER_OWNER'
      AND EXISTS (
        SELECT 1 FROM public.stations s
        WHERE s.id = target_station_id
          AND s.organization_id = public.bunkos_current_org_id()
      )
    )
    OR EXISTS (
      SELECT 1
      FROM public.user_station_assignments usa
      JOIN public.stations s ON s.id = usa.station_id
      WHERE usa.user_id = public.bunkos_current_user_id()
        AND usa.station_id = target_station_id
        AND s.organization_id = public.bunkos_current_org_id()
    );
$$;

-- Enable RLS across all tenant-scoped tables
DO $$
DECLARE
  tbl text;
  org_tables text[] := ARRAY[
    'organizations', 'zones', 'stations', 'user_profiles',
    'fuel_dispensers', 'fuel_nozzles', 'fuel_tanks', 'fuel_suppliers',
    'fuel_prices', 'fuel_price_revisions', 'shifts', 'meter_readings',
    'fuel_dispensing_records', 'sale_records', 'payment_reconciliations',
    'fuel_inventories', 'inventory_movements', 'inventory_adjustments',
    'fuel_receipts', 'dip_readings', 'lubricant_products', 'lubricant_sales',
    'credit_customers', 'credit_transactions', 'credit_payments',
    'compliance_documents', 'maintenance_records', 'audit_logs',
    'reconciliation_records', 'attendant_verifications', 'notifications',
    'daily_work_report_history', 'customer_submissions'
  ];
BEGIN
  FOREACH tbl IN ARRAY org_tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
  END LOOP;
END $$;

-- Example station-scoped policy template applied to station operational tables
DO $$
DECLARE
  tbl text;
  station_tables text[] := ARRAY[
    'fuel_dispensers', 'fuel_nozzles', 'fuel_tanks', 'fuel_prices',
    'fuel_price_revisions', 'shifts', 'meter_readings', 'fuel_dispensing_records',
    'sale_records', 'payment_reconciliations', 'fuel_inventories',
    'inventory_movements', 'inventory_adjustments', 'fuel_receipts',
    'dip_readings', 'lubricant_sales', 'compliance_documents',
    'maintenance_records', 'reconciliation_records', 'attendant_verifications',
    'daily_work_report_history'
  ];
BEGIN
  FOREACH tbl IN ARRAY station_tables LOOP
    EXECUTE format('DROP POLICY IF EXISTS bunkos_station_isolation ON public.%I;', tbl);
    EXECUTE format(
      'CREATE POLICY bunkos_station_isolation ON public.%I FOR ALL USING (public.bunkos_has_station_access(station_id)) WITH CHECK (public.bunkos_has_station_access(station_id));',
      tbl
    );
  END LOOP;
END $$;

-- Organization-level isolation policy on stations, zones, suppliers, credit, audit_logs
DROP POLICY IF EXISTS bunkos_org_stations ON public.stations;
CREATE POLICY bunkos_org_stations ON public.stations
  FOR ALL
  USING (public.bunkos_is_control_plane() OR (organization_id = public.bunkos_current_org_id() AND public.bunkos_has_station_access(id)))
  WITH CHECK (public.bunkos_is_control_plane() OR organization_id = public.bunkos_current_org_id());

DROP POLICY IF EXISTS bunkos_org_zones ON public.zones;
CREATE POLICY bunkos_org_zones ON public.zones
  FOR ALL
  USING (public.bunkos_is_control_plane() OR organization_id = public.bunkos_current_org_id())
  WITH CHECK (public.bunkos_is_control_plane() OR organization_id = public.bunkos_current_org_id());

-- Public QR feedback submission insert policy (anon allowed to submit feedback/complaint)
DROP POLICY IF EXISTS bunkos_public_qr_insert ON public.customer_submissions;
CREATE POLICY bunkos_public_qr_insert ON public.customer_submissions
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS bunkos_station_qr_select ON public.customer_submissions;
CREATE POLICY bunkos_station_qr_select ON public.customer_submissions
  FOR SELECT USING (public.bunkos_has_station_access(station_id));
