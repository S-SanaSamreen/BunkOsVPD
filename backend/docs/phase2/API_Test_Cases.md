# API Test Cases Specification (Phase 2)

Total functional Postman/Newman test cases prepared: **72** (Positive: **46**, Negative: **26**).

| Test ID | Module | Test Type | Method | Endpoint | Expected HTTP | Validation & Assertion Focus |
|---|---|---|---|---|---|---|
| TC-001 | Health | Positive | `GET` | `/health` | `200` | Verify public health check returns database status and timestamp. |
| TC-002 | Health | Negative | `DELETE` | `/health` | `405` | Unsupported HTTP method must return 405 Method Not Allowed. |
| TC-003 | Routing | Negative | `GET` | `/non-existent-endpoint-check` | `404` | Unknown path must return 404 Not Found. |
| TC-004 | Authentication | Positive | `POST` | `/auth/login` | `200` | Verify SUPER_ADMIN login issues JWT access + refresh tokens. |
| TC-005 | Authentication | Positive | `POST` | `/auth/login` | `200` | Verify DEALER_OWNER login issues JWT access + refresh tokens. |
| TC-006 | Authentication | Positive | `POST` | `/auth/login` | `200` | Verify DEALER_OWNER login issues JWT access + refresh tokens. |
| TC-007 | Authentication | Positive | `POST` | `/auth/login` | `200` | Verify STATION_MANAGER login issues JWT access + refresh tokens. |
| TC-008 | Authentication | Positive | `POST` | `/auth/login` | `200` | Verify PUMP_OPERATOR login issues JWT access + refresh tokens. |
| TC-009 | Authentication | Negative | `POST` | `/auth/login` | `401` | Wrong password returns 401 INVALID_CREDENTIALS. |
| TC-010 | Authentication | Negative | `POST` | `/auth/login` | `422` | Missing required field returns 422 REQUEST_VALIDATION_ERROR. |
| TC-011 | Authentication | Positive | `GET` | `/auth/me` | `200` | Verify Bearer JWT resolution returns user & permissions. |
| TC-012 | Authentication | Negative | `GET` | `/auth/me` | `401` | Missing Authorization header must return 401 UNAUTHORIZED. |
| TC-013 | Authentication | Positive | `POST` | `/auth/refresh` | `200` | Verify refresh endpoint rotates tokens. |
| TC-014 | Authentication | Negative | `POST` | `/auth/refresh` | `401` | Access token submitted to refresh endpoint must be rejected with 401. |
| TC-015 | Authentication | Positive | `POST` | `/auth/forgot-password` | `200` | Verify password reset request succeeds cleanly. |
| TC-016 | Authentication | Positive | `POST` | `/auth/logout` | `200` | Verify authenticated logout returns success. |
| TC-017 | Super Admin | Positive | `GET` | `/control/dashboard` | `200` | Verify ControlDashboardOverview contract. |
| TC-018 | Super Admin | Negative | `GET` | `/control/dashboard` | `403` | WEB plane role must be blocked from CONTROL endpoints (403). |
| TC-019 | Super Admin | Positive | `GET` | `/control/stations?organizationId=dealer-01&status=Active&city=Hyderabad` | `200` | Verify multi-param platform station search. |
| TC-020 | Super Admin | Positive | `POST` | `/control/organizations` | `201` | Create tenant organization as SUPER_ADMIN. |
| TC-021 | Super Admin | Negative | `GET` | `/control/organizations/org-does-not-exist` | `404` | Missing org must return 404 NOT_FOUND. |
| TC-022 | Zones | Positive | `POST` | `/zones` | `201` | Create zone under dealer-01. |
| TC-023 | Zones | Negative | `POST` | `/zones` | `409` | Duplicate zone code in same org must return 409 Conflict. |
| TC-024 | Stations | Negative | `GET` | `/stations/stn-01` | `403` | Dealer-02 cannot read Dealer-01 station stn-01. |
| TC-025 | Stations | Negative | `GET` | `/stations/stn-02` | `403` | Station Manager assigned to stn-01 cannot access stn-02. |
| TC-026 | Stations | Positive | `POST` | `/stations` | `201` | Create station as DEALER_OWNER. |
| TC-027 | Stations | Negative | `POST` | `/stations` | `409` | Duplicate station code must return 409 Conflict. |
| TC-028 | Dispensers | Positive | `POST` | `/stations/{{createdStationId}}/dispensers` | `201` | Create fuel dispenser on new station. |
| TC-029 | Dispensers | Positive | `POST` | `/stations/{{createdStationId}}/dispensers/{{createdDispenserId}}/nozzles` | `201` | Add MS nozzle to newly created dispenser. |
| TC-030 | Tanks | Positive | `POST` | `/stations/{{createdStationId}}/tanks` | `201` | Create underground tank and auto-initialize inventory record. |
| TC-031 | Tanks | Negative | `POST` | `/stations/{{createdStationId}}/tanks` | `422` | Zero/negative tank capacity must be rejected with 422. |
| TC-032 | Suppliers | Positive | `POST` | `/suppliers` | `201` | Create supplier as DEALER_OWNER. |
| TC-033 | Users | Negative | `GET` | `/users` | `403` | Pump operator cannot list managed user directory. |
| TC-034 | Fuel Pricing | Negative | `PUT` | `/stations/stn-01/fuel-prices` | `422` | Non-positive fuel price must return 422. |
| TC-035 | Fuel Pricing | Positive | `PUT` | `/stations/stn-01/fuel-prices` | `200` | Update MS price to 108.00 and record revision. |
| TC-036 | Shifts | Positive | `POST` | `/shifts` | `201` | Create scheduled shift. |
| TC-037 | Shifts | Positive | `POST` | `/shifts/{{createdShiftId}}/start` | `200` | Transition Scheduled -> Open. |
| TC-038 | Meter Readings | Positive | `PUT` | `/meter-readings/batch` | `200` | Save opening meter reading 2000.0. |
| TC-039 | Meter Readings | Negative | `PUT` | `/meter-readings/batch` | `422` | Closing meter reading lower than opening must fail with 422. |
| TC-040 | Meter Readings | Positive | `PUT` | `/meter-readings/batch` | `200` | Save closing meter reading 2100.0 (100 L dispensed). |
| TC-041 | Fuel Dispensing | Positive | `PUT` | `/fuel-dispensing` | `200` | Verify server-side gross amount derivation. |
| TC-042 | Sales & Reconciliation | Positive | `PUT` | `/payment-reconciliations` | `200` | Reconcile exact expected collection (10,800). |
| TC-043 | Shifts | Negative | `POST` | `/shifts/{{createdShiftId}}/close` | `422` | Open shift cannot jump directly to Closed without Submit + Verify. |
| TC-044 | Shifts | Positive | `POST` | `/shifts/{{createdShiftId}}/submit` | `200` | Submit shift by operator. |
| TC-045 | Shifts | Positive | `POST` | `/shifts/{{createdShiftId}}/verify` | `200` | Verify shift by station manager. |
| TC-046 | Shifts | Positive | `POST` | `/shifts/{{createdShiftId}}/close` | `200` | Close verified shift. |
| TC-047 | Fuel Receipts | Positive | `POST` | `/fuel-receipts` | `201` | Create receipt with -10L variance. |
| TC-048 | Fuel Receipts | Positive | `PATCH` | `/fuel-receipts/{{createdReceiptId}}` | `200` | Partial update recalculates variance. |
| TC-049 | Fuel Receipts | Negative | `POST` | `/fuel-receipts/{{createdReceiptId}}/verify` | `422` | Returning receipt without returnReason must return 422. |
| TC-050 | Inventory | Positive | `POST` | `/inventory/adjustments` | `201` | Create pending negative adjustment request to test approve guard next. |
| TC-051 | Inventory | Negative | `POST` | `/inventory/adjustments/{{badAdjId}}/approve` | `422` | Approving adjustment that puts tank below 0L must return 422. |
| TC-052 | Dip Readings | Positive | `POST` | `/stations/stn-01/dip-readings/batch` | `200` | Log valid opening dip reading. |
| TC-053 | Lubricants | Negative | `PUT` | `/lubricants/sales/batch` | `422` | Closing > Opening lubricant count must fail 422. |
| TC-054 | Lubricants | Positive | `PUT` | `/lubricants/sales/batch` | `200` | Save draft lubricant entry (3 sold). |
| TC-055 | Lubricants | Positive | `DELETE` | `/lubricants/sales/{{createdLubeSaleId}}` | `200` | Draft lubricant entry can be deleted cleanly. |
| TC-056 | Credit | Negative | `POST` | `/credit/payments` | `422` | Zero/negative credit payment must fail 422. |
| TC-057 | Credit | Positive | `POST` | `/credit/payments` | `201` | Record valid fleet credit payment. |
| TC-058 | Compliance | Positive | `POST` | `/compliance/documents` | `201` | Create compliance document. |
| TC-059 | Compliance | Positive | `GET` | `/compliance/documents/{{createdComplianceId}}/versions` | `200` | Verify version history endpoint. |
| TC-060 | Maintenance | Positive | `POST` | `/maintenance` | `201` | Create maintenance ticket. |
| TC-061 | Maintenance | Negative | `POST` | `/maintenance/{{createdMaintId}}/invalid-action` | `422` | ISS-002 check: Unsupported maintenance action must return 422 (not 500). |
| TC-062 | Audits | Negative | `POST` | `/audits/reconciliations/rec-var-01/invalid-action` | `422` | ISS-002 check: Unsupported audit reconciliation action must return 422 (not 500). |
| TC-063 | Variances | Negative | `POST` | `/variances/rec-var-01/invalid-action` | `422` | ISS-002 check: Unsupported variance action must return 422 (not 500). |
| TC-064 | Verification | Negative | `POST` | `/verification-queue/ver-01/invalid-action` | `422` | ISS-002 check: Unsupported verification action must return 422 (not silently return item). |
| TC-065 | Feedback | Positive | `POST` | `/feedback/submissions` | `201` | Public unauthenticated customer QR submission. |
| TC-066 | Feedback | Negative | `PATCH` | `/feedback/submissions/{{createdFeedbackId}}/review` | `401` | Reviewing feedback requires manager/dealer auth (401 without token). |
| TC-067 | Daily Work Reports | Positive | `POST` | `/daily-work-reports/history` | `201` | Save manually generated Daily Work Report snapshot. |
| TC-068 | Daily Work Reports | Positive | `GET` | `/daily-work-reports/history?stationId=stn-01` | `200` | Retrieve manually generated Daily Work Report history. |
| TC-069 | Reports & Dashboards | Positive | `GET` | `/reports/SALES?stationId=stn-01` | `200` | Verify sales report dataset columns, rows, and metrics. |
| TC-070 | Reports & Dashboards | Positive | `GET` | `/dashboard/dealer` | `200` | Verify Dealer Dashboard KPIs and telemetry contract. |
| TC-071 | Reports & Dashboards | Positive | `GET` | `/dashboard/manager?stationId=stn-01` | `200` | Verify Manager Dashboard contract. |
| TC-072 | Reports & Dashboards | Positive | `GET` | `/dashboard/attendant` | `200` | Verify Attendant Dashboard contract. |
