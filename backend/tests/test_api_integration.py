from tests.conftest import login_headers


def test_health_and_swagger_docs(client):
    root = client.get("/")
    assert root.status_code == 200
    assert root.json()["status"] == "ok"

    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["database"] == "connected"

    assert client.get("/docs").status_code == 200
    assert client.get("/redoc").status_code == 200
    openapi = client.get("/openapi.json")
    assert openapi.status_code == 200
    assert "/api/v1/auth/login" in openapi.json()["paths"]


def test_auth_all_roles_refresh_and_failures(client):
    # Invalid password
    bad = client.post("/api/v1/auth/login", json={"identifier": "dealer@highwayfuels.com", "password": "wrong"})
    assert bad.status_code == 401

    # Valid logins across roles
    for email, expected_role in [
        ("admin@bunkos.com", "SUPER_ADMIN"),
        ("support@bunkos.com", "SUPPORT_AGENT"),
        ("auditor@bunkos.com", "COMPLIANCE_AUDITOR"),
        ("dealer@highwayfuels.com", "DEALER_OWNER"),
        ("manager@highwayfuels.com", "STATION_MANAGER"),
        ("attendant@highwayfuels.com", "PUMP_OPERATOR"),
    ]:
        res = client.post("/api/v1/auth/login", json={"identifier": email, "password": "password123"})
        assert res.status_code == 200
        data = res.json()
        assert data["user"]["role"] == expected_role
        assert data["tokens"]["accessToken"]

        me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {data['tokens']['accessToken']}"})
        assert me.status_code == 200
        assert me.json()["user"]["role"] == expected_role

        ref = client.post("/api/v1/auth/refresh", json={"refreshToken": data["tokens"]["refreshToken"]})
        assert ref.status_code == 200
        assert ref.json()["tokens"]["accessToken"]

    fp = client.post("/api/v1/auth/forgot-password", json={"email": "manager@highwayfuels.com"})
    assert fp.status_code == 200
    assert fp.json()["success"] is True


def test_multi_tenant_isolation_and_rbac(client):
    dealer2_hdr = login_headers(client, "ops@deccanpetro.com")
    mgr1_hdr = login_headers(client, "manager@highwayfuels.com")
    op_hdr = login_headers(client, "attendant@highwayfuels.com")

    # Cross-tenant isolation: dealer-02 cannot read or write dealer-01's station stn-01
    assert client.get("/api/v1/stations/stn-01", headers=dealer2_hdr).status_code == 403
    assert client.get("/api/v1/shifts?stationId=stn-01", headers=dealer2_hdr).status_code == 403

    # Station-level isolation: manager of stn-01 cannot access stn-02 (belongs to stn-02 manager)
    assert client.get("/api/v1/stations/stn-02", headers=mgr1_hdr).status_code == 403

    # Role isolation: Pump operator cannot access control plane or create stations
    assert client.get("/api/v1/control/organizations", headers=op_hdr).status_code == 403
    assert client.post(
        "/api/v1/stations",
        headers=op_hdr,
        json={
            "name": "Unauthorized Bunk",
            "code": "UNAUTH-1",
            "address": "Addr",
            "city": "City",
            "state": "State",
            "postalCode": "500001",
            "phone": "9999999999",
        },
    ).status_code == 403


def test_control_plane_and_zones_crud(client):
    admin_hdr = login_headers(client, "admin@bunkos.com")
    dealer_hdr = login_headers(client, "dealer@highwayfuels.com")

    dash = client.get("/api/v1/control/dashboard", headers=admin_hdr)
    assert dash.status_code == 200
    dash_body = dash.json()
    for key in (
        "totalOrganizations",
        "activeOrganizations",
        "totalStations",
        "activeStations",
        "totalUsers",
        "activeUsers",
        "activeSubscriptions",
        "trialOrganizations",
        "pastDueOrganizations",
        "openSupportTickets",
    ):
        assert key in dash_body["metrics"]
    assert isinstance(dash_body["recentOrganizations"], list)
    assert len(dash_body["recentOrganizations"]) >= 2
    assert isinstance(dash_body["recentSupportIssues"], list)
    assert isinstance(dash_body["recentAuditLogs"], list)
    assert "lastRefreshedAt" in dash_body
    orgs = client.get("/api/v1/control/organizations", headers=admin_hdr)
    assert orgs.status_code == 200
    assert len(orgs.json()) >= 2

    zone_res = client.post(
        "/api/v1/zones",
        headers=dealer_hdr,
        json={"name": "Coastal Zone", "code": "COAST-01", "state": "Andhra Pradesh", "region": "South"},
    )
    assert zone_res.status_code == 201
    assert zone_res.json()["code"] == "COAST-01"


def test_stations_dispensers_tanks_suppliers_users_crud(client):
    dealer_hdr = login_headers(client, "dealer@highwayfuels.com")

    # Create station
    st_res = client.post(
        "/api/v1/stations",
        headers=dealer_hdr,
        json={
            "name": "Outer Ring Bunk",
            "code": "STN-ORR-99",
            "address": "Exit 14 ORR",
            "city": "Hyderabad",
            "state": "Telangana",
            "postalCode": "500075",
            "phone": "+91 98490 99999",
        },
    )
    assert st_res.status_code == 201
    st_id = st_res.json()["id"]

    # Create dispenser + nozzle
    dsp_res = client.post(
        f"/api/v1/stations/{st_id}/dispensers",
        headers=dealer_hdr,
        json={
            "dispenserNumber": "MPD-99",
            "name": "Bay 99 Dispenser",
            "operatingStatus": "Open",
            "status": "Active",
        },
    )
    assert dsp_res.status_code == 201
    dsp_id = dsp_res.json()["id"]

    nz_res = client.post(
        f"/api/v1/stations/{st_id}/dispensers/{dsp_id}/nozzles",
        headers=dealer_hdr,
        json={"nozzleNumber": "N99", "fuelTypeId": "ft-ms", "status": "Active"},
    )
    assert nz_res.status_code == 201

    # Create tank
    tnk_res = client.post(
        f"/api/v1/stations/{st_id}/tanks",
        headers=dealer_hdr,
        json={
            "tankNumber": "T-99",
            "name": "Tank 99 MS",
            "capacity": 25000,
            "fuelTypeId": "ft-ms",
            "operatingStatus": "Open",
            "status": "Active",
        },
    )
    assert tnk_res.status_code == 201

    # Create supplier
    sup_res = client.post(
        "/api/v1/suppliers",
        headers=dealer_hdr,
        json={
            "name": "BPCL Depot",
            "code": "BPCL-99",
            "contactPerson": "Ajay",
            "phone": "9848011223",
            "address": "Depot Rd",
            "city": "Hyderabad",
            "state": "Telangana",
            "postalCode": "500001",
        },
    )
    assert sup_res.status_code == 201


def test_forecourt_shift_meter_dispensing_reconciliation_workflow(client):
    mgr_hdr = login_headers(client, "manager@highwayfuels.com")
    op_hdr = login_headers(client, "attendant@highwayfuels.com")

    # 1. Update Fuel Price & check revision
    fp_res = client.put(
        "/api/v1/stations/stn-01/fuel-prices",
        headers=mgr_hdr,
        json={
            "stationId": "stn-01",
            "effectiveFrom": "2026-12-02T09:00:00Z",
            "reason": "RSP adjustment",
            "updates": [{"fuelTypeId": "ft-ms", "newPrice": 108.00}],
        },
    )
    assert fp_res.status_code == 200
    revs = client.get("/api/v1/stations/stn-01/fuel-prices/revisions", headers=mgr_hdr)
    assert revs.status_code == 200
    assert any(r["newPrice"] == 108.0 for r in revs.json())

    # 2. Create -> Start -> Meter Readings -> Dispensing -> Reconciliation -> Submit -> Verify -> Close
    sh_res = client.post(
        "/api/v1/shifts",
        headers=mgr_hdr,
        json={
            "stationId": "stn-01",
            "name": "Test Night Shift",
            "shiftDate": "2026-12-02",
            "startTime": "22:00",
            "endTime": "06:00",
            "attendantIds": ["usr-op-01"],
        },
    )
    assert sh_res.status_code == 201
    shift_id = sh_res.json()["id"]

    assert client.post(f"/api/v1/shifts/{shift_id}/start", headers=op_hdr).status_code == 200

    # Opening reading
    open_mr = client.put(
        "/api/v1/meter-readings/batch",
        headers=op_hdr,
        json={
            "stationId": "stn-01",
            "shiftId": shift_id,
            "readingType": "OPENING",
            "status": "Submitted",
            "entries": [{"dispenserId": "dsp-01-01", "nozzleId": "nz-01-01-01", "readingValue": 1000.0}],
        },
    )
    assert open_mr.status_code == 200

    # Closing reading validation: closing < opening must fail 422
    bad_close = client.put(
        "/api/v1/meter-readings/batch",
        headers=op_hdr,
        json={
            "stationId": "stn-01",
            "shiftId": shift_id,
            "readingType": "CLOSING",
            "status": "Submitted",
            "entries": [{"dispenserId": "dsp-01-01", "nozzleId": "nz-01-01-01", "readingValue": 900.0}],
        },
    )
    assert bad_close.status_code == 422

    # Valid closing reading (1250 - 1000 = 250 L)
    good_close = client.put(
        "/api/v1/meter-readings/batch",
        headers=op_hdr,
        json={
            "stationId": "stn-01",
            "shiftId": shift_id,
            "readingType": "CLOSING",
            "status": "Submitted",
            "entries": [{"dispenserId": "dsp-01-01", "nozzleId": "nz-01-01-01", "readingValue": 1250.0}],
        },
    )
    assert good_close.status_code == 200

    # Fuel dispensing calculates 250 * 108.00 = 27,000.00
    disp_res = client.put(
        "/api/v1/fuel-dispensing",
        headers=op_hdr,
        json={
            "stationId": "stn-01",
            "shiftId": shift_id,
            "dispenserId": "dsp-01-01",
            "nozzleId": "nz-01-01-01",
            "fuelTypeId": "ft-ms",
            "openingReadingValue": 1000.0,
            "closingReadingValue": 1250.0,
            "status": "Submitted",
        },
    )
    assert disp_res.status_code == 200
    assert disp_res.json()["dispensedQuantity"] == 250.0
    assert disp_res.json()["grossAmount"] == 27000.0

    # Payment reconciliation computes variance against expected 27,000
    rec_res = client.put(
        "/api/v1/payment-reconciliations",
        headers=op_hdr,
        json={
            "stationId": "stn-01",
            "shiftId": shift_id,
            "cashAmount": 10000.0,
            "upiAmount": 12000.0,
            "cardAmount": 5000.0,
            "status": "Submitted",
        },
    )
    assert rec_res.status_code == 200
    assert rec_res.json()["expectedAmount"] == 27000.0
    assert rec_res.json()["recordedAmount"] == 27000.0
    assert rec_res.json()["variance"] == 0.0

    assert client.post(f"/api/v1/shifts/{shift_id}/submit", headers=op_hdr).status_code == 200
    assert client.post(f"/api/v1/shifts/{shift_id}/verify", headers=mgr_hdr).status_code == 200
    assert client.post(f"/api/v1/shifts/{shift_id}/close", headers=mgr_hdr).status_code == 200


def test_inventory_receipts_dips_lubricants_credit_compliance_maintenance_reports_and_feedback(client):
    mgr_hdr = login_headers(client, "manager@highwayfuels.com")
    op_hdr = login_headers(client, "attendant@highwayfuels.com")
    dealer_hdr = login_headers(client, "dealer@highwayfuels.com")

    # Verify fuel receipt credits inventory transactionally
    inv_before = client.get("/api/v1/inventory?stationId=stn-01&tankId=tnk-01-01", headers=mgr_hdr).json()[0]["closingStock"]
    ver_rec = client.post(
        "/api/v1/fuel-receipts/rec-01/verify",
        headers=mgr_hdr,
        json={"action": "verify"},
    )
    assert ver_rec.status_code == 200
    inv_after = client.get("/api/v1/inventory?stationId=stn-01&tankId=tnk-01-01", headers=mgr_hdr).json()[0]["closingStock"]
    assert inv_after == inv_before + 11985.0

    # Dip reading batch
    dip_res = client.post(
        "/api/v1/stations/stn-01/dip-readings/batch",
        headers=mgr_hdr,
        json={
            "stationId": "stn-01",
            "readingDate": "2026-12-02",
            "readingType": "CLOSING",
            "entries": [{"tankId": "tnk-01-01", "dipLevelCm": 190.0, "waterLevelMm": 0.0, "measuredVolumeLitres": inv_after}],
        },
    )
    assert dip_res.status_code == 200

    # Lubricants batch validation (closing > opening rejected)
    bad_lube = client.put(
        "/api/v1/lubricants/sales/batch",
        headers=op_hdr,
        json={
            "inputs": [
                {
                    "stationId": "stn-01",
                    "shiftId": "sh-01",
                    "shiftCode": "SH-20261202-M1",
                    "saleDate": "2026-12-02",
                    "attendantId": "usr-op-01",
                    "attendantName": "Ramesh Kannan",
                    "productId": "lub-4t-10w30",
                    "packOptionId": "pack-900ml",
                    "openingQty": 10,
                    "closingQty": 12,
                }
            ],
            "submitToManager": True,
        },
    )
    assert bad_lube.status_code == 422

    # Credit payment reduces outstanding
    pay_res = client.post(
        "/api/v1/credit/payments",
        headers=dealer_hdr,
        json={
            "customerId": "cust-01",
            "paymentDate": "2026-12-02",
            "amount": 45000.0,
            "paymentMethod": "UPI",
        },
    )
    assert pay_res.status_code == 201
    custs = client.get("/api/v1/credit/customers", headers=dealer_hdr).json()
    assert custs[0]["currentOutstanding"] == 100000.0

    # Public QR feedback submission (no auth) + manager review
    fb_post = client.post(
        "/api/v1/feedback/submissions",
        json={
            "type": "feedback",
            "stationId": "stn-01",
            "name": "Amit",
            "phone": "9876543210",
            "message": "Fast service",
            "rating": 5,
        },
    )
    assert fb_post.status_code == 201
    sub_id = fb_post.json()["id"]
    fb_rev = client.patch(f"/api/v1/feedback/submissions/{sub_id}/review", headers=mgr_hdr)
    assert fb_rev.status_code == 200
    assert fb_rev.json()["status"] == "reviewed"

    # Daily Work Reports History manual save & list
    hist_post = client.post(
        "/api/v1/daily-work-reports/history",
        headers=mgr_hdr,
        json={
            "reportType": "ONE_DAY",
            "reportTypeLabel": "One-Day Report",
            "fromDate": "2026-12-02",
            "toDate": "2026-12-02",
            "totalDays": 1,
            "bunkId": "stn-01",
            "bunkCode": "STN-HYD-04",
            "bunkName": "Highway Super Fuels",
            "totalRevenue": 150000.0,
            "netSummary": 142000.0,
            "compiledReport": {"sample": True},
        },
    )
    assert hist_post.status_code == 201
    assert len(client.get("/api/v1/daily-work-reports/history?stationId=stn-01", headers=mgr_hdr).json()) >= 1

    # Dashboards & Analytics
    assert client.get("/api/v1/dashboard/dealer", headers=dealer_hdr).status_code == 200
    assert client.get("/api/v1/dashboard/manager?stationId=stn-01", headers=mgr_hdr).status_code == 200
    assert client.get("/api/v1/dashboard/attendant", headers=op_hdr).status_code == 200
    assert client.get("/api/v1/analytics", headers=dealer_hdr).status_code == 200
    assert client.get("/api/v1/manager/daily-operations?stationId=stn-01", headers=mgr_hdr).status_code == 200


def test_compliance_maintenance_variances_notifications_settings_and_detail_routes(client):
    dealer_hdr = login_headers(client, "dealer@highwayfuels.com")
    mgr_hdr = login_headers(client, "manager@highwayfuels.com")
    op_hdr = login_headers(client, "attendant@highwayfuels.com")

    # 1. Fuel receipt create -> partial PATCH -> submit -> GET detail
    sup_id = client.get("/api/v1/suppliers", headers=mgr_hdr).json()[0]["id"]
    new_rec = client.post(
        "/api/v1/fuel-receipts",
        headers=mgr_hdr,
        json={
            "stationId": "stn-01",
            "supplierId": sup_id,
            "deliveryNumber": "DLV-9901",
            "tankerNumber": "TS09UB9901",
            "driverName": "Raju",
            "deliveryDate": "2026-12-02",
            "receivingTankId": "tnk-01-01",
            "expectedQuantity": 10000.0,
            "receivedQuantity": 9990.0,
            "notes": "Initial receipt",
        },
    )
    assert new_rec.status_code == 201
    rec_id = new_rec.json()["id"]
    patched = client.patch(
        f"/api/v1/fuel-receipts/{rec_id}",
        headers=mgr_hdr,
        json={"receivedQuantity": 10000.0, "notes": "Updated dip"},
    )
    assert patched.status_code == 200
    assert patched.json()["variance"] == 0.0
    sub_rec = client.post(f"/api/v1/fuel-receipts/{rec_id}/submit", headers=mgr_hdr)
    assert sub_rec.status_code == 200
    assert sub_rec.json()["status"] == "Under Verification"
    assert client.get(f"/api/v1/fuel-receipts/{rec_id}", headers=mgr_hdr).status_code == 200

    # 2. Lubricant valid draft batch -> DELETE draft entry
    lube_ok = client.put(
        "/api/v1/lubricants/sales/batch",
        headers=op_hdr,
        json={
            "inputs": [
                {
                    "stationId": "stn-01",
                    "shiftId": "sh-01",
                    "shiftCode": "SH-20261202-M1",
                    "saleDate": "2026-12-02",
                    "attendantId": "usr-op-01",
                    "attendantName": "Ramesh Kannan",
                    "productId": "lub-4t-10w30",
                    "packOptionId": "pack-900ml",
                    "openingQty": 10,
                    "closingQty": 7,
                }
            ],
            "submitToManager": False,
        },
    )
    assert lube_ok.status_code == 200
    entry_id = lube_ok.json()[0]["id"]
    assert client.delete(f"/api/v1/lubricants/sales/{entry_id}", headers=op_hdr).status_code == 200

    # 3. Compliance create -> new version -> versions chain -> archive -> detail
    comp = client.post(
        "/api/v1/compliance/documents",
        headers=mgr_hdr,
        json={
            "stationId": "stn-01",
            "documentType": "SAFETY_DOCUMENT",
            "title": "PESO Fire Clearance",
            "documentNumber": "FS-2026-101",
            "expiryDate": "2027-06-30",
        },
    )
    assert comp.status_code == 201
    comp_id = comp.json()["id"]
    comp_v2 = client.patch(
        f"/api/v1/compliance/documents/{comp_id}",
        headers=mgr_hdr,
        json={
            "stationId": "stn-01",
            "documentType": "SAFETY_DOCUMENT",
            "title": "PESO Fire Clearance Renewed",
            "documentNumber": "FS-2026-102",
            "expiryDate": "2028-06-30",
            "createNewVersion": True,
        },
    )
    assert comp_v2.status_code == 200
    v2_id = comp_v2.json()["id"]
    assert comp_v2.json()["version"] == 2
    versions = client.get(f"/api/v1/compliance/documents/{v2_id}/versions", headers=mgr_hdr)
    assert versions.status_code == 200
    assert len(versions.json()) >= 2
    assert client.get(f"/api/v1/compliance/documents/{v2_id}", headers=mgr_hdr).status_code == 200
    assert client.post(f"/api/v1/compliance/documents/{v2_id}/archive", headers=mgr_hdr).json()["status"] == "ARCHIVED"

    # 4. Maintenance create -> assign -> start -> complete -> verify -> close + detail
    mnt = client.post(
        "/api/v1/maintenance",
        headers=mgr_hdr,
        json={
            "stationId": "stn-01",
            "assetType": "DISPENSER",
            "assetId": "dsp-01-01",
            "assetName": "Bay 1 MPD",
            "title": "Nozzle display flicker",
            "description": "LCD backlight intermittent",
            "priority": "MEDIUM",
        },
    )
    assert mnt.status_code == 201
    mnt_id = mnt.json()["id"]
    assert client.get(f"/api/v1/maintenance/{mnt_id}", headers=mgr_hdr).status_code == 200
    assert client.post(f"/api/v1/maintenance/{mnt_id}/assign", headers=mgr_hdr, json={"assignedTo": "Tech Arvind"}).json()["status"] == "ASSIGNED"
    assert client.post(f"/api/v1/maintenance/{mnt_id}/start", headers=mgr_hdr).json()["status"] == "IN_PROGRESS"
    assert client.post(f"/api/v1/maintenance/{mnt_id}/complete", headers=mgr_hdr, json={"completionNotes": "Replaced PCB"}).json()["status"] == "COMPLETED"
    assert client.post(f"/api/v1/maintenance/{mnt_id}/verify", headers=mgr_hdr, json={"verificationNotes": "Tested OK"}).json()["status"] == "VERIFIED"
    assert client.post(f"/api/v1/maintenance/{mnt_id}/close", headers=mgr_hdr).json()["status"] == "CLOSED"

    # 5. Detail endpoints for meter readings, dispensing, sales, credit, audits, variances, verification queue, notifications & settings
    mrs = client.get("/api/v1/meter-readings?stationId=stn-01", headers=mgr_hdr).json()
    assert client.get(f"/api/v1/meter-readings/{mrs[0]['id']}", headers=mgr_hdr).status_code == 200
    dsps = client.get("/api/v1/fuel-dispensing?stationId=stn-01", headers=mgr_hdr).json()
    if dsps:
        assert client.get(f"/api/v1/fuel-dispensing/{dsps[0]['id']}", headers=mgr_hdr).status_code == 200
    sales = client.get("/api/v1/sales?stationId=stn-01", headers=mgr_hdr).json()
    if sales:
        assert client.get(f"/api/v1/sales/{sales[0]['id']}", headers=mgr_hdr).status_code == 200
    assert client.get("/api/v1/credit/customers/cust-01", headers=dealer_hdr).status_code == 200
    audits = client.get("/api/v1/audits/logs", headers=dealer_hdr).json()
    if audits:
        assert client.get(f"/api/v1/audits/logs/{audits[0]['id']}", headers=dealer_hdr).status_code == 200
    recs = client.get("/api/v1/audits/reconciliations?stationId=stn-01", headers=mgr_hdr).json()
    if recs:
        assert client.get(f"/api/v1/audits/reconciliations/{recs[0]['id']}", headers=mgr_hdr).status_code == 200
    vars_list = client.get("/api/v1/variances?stationId=stn-01", headers=mgr_hdr).json()
    if vars_list:
        assert client.get(f"/api/v1/variances/{vars_list[0]['id']}", headers=mgr_hdr).status_code == 200
    vq = client.get("/api/v1/verification-queue?stationId=stn-01", headers=mgr_hdr).json()
    if vq:
        assert client.get(f"/api/v1/verification-queue/{vq[0]['id']}", headers=mgr_hdr).status_code == 200
    notifs = client.get("/api/v1/notifications", headers=mgr_hdr).json()
    assert client.get("/api/v1/notifications/unread-count", headers=mgr_hdr).status_code == 200
    if notifs:
        nid = notifs[0]["id"]
        assert client.get(f"/api/v1/notifications/{nid}", headers=mgr_hdr).status_code == 200
        assert client.patch(f"/api/v1/notifications/{nid}/read", headers=mgr_hdr).json()["status"] == "READ"
    assert client.get("/api/v1/settings/user", headers=mgr_hdr).status_code == 200
    assert client.get("/api/v1/settings/organization", headers=dealer_hdr).status_code == 200
    assert client.get("/api/v1/settings/station/stn-01", headers=mgr_hdr).status_code == 200

    # 6. Negative boundary regressions fixed in Phase 2
    bad_tank = client.post(
        "/api/v1/stations/stn-01/tanks",
        headers=dealer_hdr,
        json={
            "tankNumber": "T-ZERO",
            "name": "Zero Cap Tank",
            "capacity": 0,
            "fuelTypeId": "ft-ms",
            "operatingStatus": "Open",
            "status": "Active",
        },
    )
    assert bad_tank.status_code == 422

    assert client.post(f"/api/v1/maintenance/{mnt_id}/invalid-action", headers=mgr_hdr, json={}).status_code == 422
    if recs:
        assert client.post(f"/api/v1/audits/reconciliations/{recs[0]['id']}/invalid-action", headers=mgr_hdr, json={}).status_code == 422
    if vars_list:
        assert client.post(f"/api/v1/variances/{vars_list[0]['id']}/invalid-action", headers=mgr_hdr, json={}).status_code == 422
    if vq:
        assert client.post(f"/api/v1/verification-queue/{vq[0]['id']}/invalid-action", headers=mgr_hdr, json={}).status_code == 422
