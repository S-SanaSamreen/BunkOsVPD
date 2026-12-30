from cache import cached_read
from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from auth_utils import get_current_user, require_roles
from database import supabase

router = APIRouter(prefix="/control", tags=["control"])


def _serialize_org(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "legalName": row["legal_name"],
        "contactPerson": row["contact_person"],
        "email": row["email"],
        "phone": row.get("phone") or "",
        "status": row.get("status") or "Active",
        "subscriptionPlan": row.get("subscription_plan") or "Growth",
        "subscriptionStatus": row.get("subscription_status") or "Active",
        "subscriptionRenewalDate": row.get("subscription_renewal_date"),
        "stationCount": int(row.get("station_count") or 0),
        "userCount": int(row.get("user_count") or 0),
        "activeUsersCount": int(row.get("active_users_count") or 0),
        "address": row.get("address") or "",
        "city": row.get("city") or "",
        "state": row.get("state") or "",
        "country": row.get("country") or "India",
        "timezone": row.get("timezone") or "Asia/Kolkata",
        "createdAt": row.get("created_at"),
        "lastActivityAt": row.get("last_activity_at"),
        "enabledFeatures": row.get("enabled_features") or [],
    }


def _serialize_plan(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "code": row["code"],
        "description": row.get("description") or "",
        "pricePerMonth": float(row.get("price_per_month") or 0),
        "billingInterval": row.get("billing_interval") or "MONTHLY",
        "maxStations": int(row.get("max_stations") or 5),
        "maxUsers": int(row.get("max_users") or 25),
        "status": row.get("status") or "Active",
        "features": row.get("features") or [],
        "subscriberCount": int(row.get("subscriber_count") or 0),
    }


def _serialize_subscription(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "organizationId": row["organization_id"],
        "organizationName": row["organization_name"],
        "planId": row["plan_id"],
        "planName": row["plan_name"],
        "status": row.get("status") or "Active",
        "amount": float(row.get("amount") or 0),
        "billingInterval": row.get("billing_interval") or "MONTHLY",
        "startDate": row.get("start_date"),
        "renewalDate": row.get("renewal_date"),
        "currentStationsCount": int(row.get("current_stations_count") or 0),
        "maxStations": int(row.get("max_stations") or 5),
        "currentUsersCount": int(row.get("current_users_count") or 0),
        "maxUsers": int(row.get("max_users") or 25),
        "autoRenew": bool(row.get("auto_renew", True)),
    }


def _serialize_feature(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "key": row["key"],
        "name": row["name"],
        "category": row["category"],
        "description": row.get("description") or "",
        "globalStatus": row.get("global_status") or "ENABLED",
        "enabledOrgCount": int(row.get("enabled_org_count") or 0),
        "tierRequirement": row.get("tier_requirement") or "Starter",
        "updatedAt": row.get("updated_at"),
    }


def _serialize_support_issue(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "organizationId": row["organization_id"],
        "organizationName": row["organization_name"],
        "stationId": row.get("station_id"),
        "stationName": row.get("station_name"),
        "reportedBy": row["reported_by"],
        "reportedByEmail": row["reported_by_email"],
        "category": row.get("category") or "GENERAL",
        "priority": row.get("priority") or "MEDIUM",
        "status": row.get("status") or "OPEN",
        "subject": row["subject"],
        "description": row["description"],
        "assignedTo": row.get("assigned_to"),
        "internalNotes": row.get("internal_notes") or [],
        "createdAt": row.get("created_at"),
        "updatedAt": row.get("updated_at"),
    }


def _infer_actor_role(actor: str) -> str:
    low = (actor or "").lower()
    if "attendant" in low or "usr-op-" in low or "operator" in low:
        return "Pump Attendant"
    if "manager" in low:
        return "Station Manager"
    if "dealer" in low:
        return "Dealer Owner"
    if "auditor" in low:
        return "Compliance Auditor"
    if "support" in low:
        return "Support Agent"
    return "Super Admin"


def _serialize_platform_audit(row: Dict[str, Any], org_names: Dict[str, str]) -> Dict[str, Any]:
    org_id = row.get("dealer_id")
    actor = row.get("performed_by") or "Control Admin"
    return {
        "id": row["id"],
        "timestamp": row.get("performed_at"),
        "actor": actor,
        "actorEmail": "admin@bunkos.com",
        "actorRole": _infer_actor_role(actor),
        "action": f'{row.get("entity_type", "SYSTEM")}_{row.get("action", "UPDATED")}',
        "organizationId": org_id,
        "organizationName": org_names.get(org_id or "", "Platform"),
        "resource": row.get("entity_type") or "System",
        "resourceId": row.get("entity_id") or row["id"],
        "result": "SUCCESS",
        "ipAddress": "127.0.0.1",
        "details": row.get("description") or "",
    }


@router.get("/overview")
@cached_read(15)
def get_dashboard_overview(
    _user: Dict[str, Any] = Depends(require_roles("SUPER_ADMIN", "SUPPORT_AGENT", "COMPLIANCE_AUDITOR")),
):
    orgs = supabase.table("organizations").select("*").execute().data or []
    stations = supabase.table("stations").select("id, status, created_at").execute().data or []
    users = supabase.table("users").select("id, status").execute().data or []
    subs = supabase.table("organization_subscriptions").select("status").execute().data or []
    issues = supabase.table("support_issues").select("*").order("created_at", desc=True).execute().data or []
    audits = supabase.table("audit_logs").select("*").order("performed_at", desc=True).limit(10).execute().data or []

    org_names = {o["id"]: o["name"] for o in orgs}
    plan_counts = Counter(o.get("subscription_plan") or "Starter" for o in orgs)
    total_orgs = len(orgs) or 1

    # Build real 6-month cumulative station growth trend from stations.created_at
    now_dt = datetime.now(timezone.utc)
    month_buckets = []
    for offset in range(5, -1, -1):
        total_months = (now_dt.year * 12 + (now_dt.month - 1)) - offset
        y, m = divmod(total_months, 12)
        m += 1
        month_dt = datetime(y, m, 1, tzinfo=timezone.utc)
        ym = f"{y:04d}-{m:02d}"
        count = sum(
            1 for s in stations
            if not s.get("created_at") or str(s["created_at"])[:7] <= ym
        )
        month_buckets.append({"label": month_dt.strftime("%b"), "value": count})

    return {
        "metrics": {
            "totalOrganizations": len(orgs),
            "activeOrganizations": sum(1 for o in orgs if o.get("status") == "Active"),
            "totalStations": len(stations),
            "activeStations": sum(1 for s in stations if s.get("status") == "Active"),
            "totalUsers": len(users),
            "activeUsers": sum(1 for u in users if u.get("status") == "Active"),
            "activeSubscriptions": sum(1 for s in subs if s.get("status") == "Active") or sum(1 for o in orgs if o.get("subscription_status") == "Active"),
            "trialOrganizations": sum(1 for o in orgs if o.get("status") == "Trial"),
            "pastDueOrganizations": sum(1 for o in orgs if o.get("subscription_status") == "Past Due" or o.get("status") == "Suspended"),
            "openSupportTickets": sum(1 for t in issues if t.get("status") not in {"RESOLVED", "CLOSED"}),
        },
        "growthTrend": month_buckets,
        "subscriptionDistribution": [
            {"label": plan, "value": count, "formattedValue": f"{round((count / total_orgs) * 100)}% ({count})"}
            for plan, count in plan_counts.items()
        ],
        "recentOrganizations": [_serialize_org(o) for o in orgs[:5]],
        "recentAuditLogs": [_serialize_platform_audit(a, org_names) for a in audits[:5]],
        "recentSupportIssues": [_serialize_support_issue(i) for i in issues[:5]],
        "lastRefreshedAt": datetime.now(timezone(timedelta(hours=5, minutes=30))).strftime("%I:%M %p"),
    }


@router.get("/organizations")
def get_organizations(
    search: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    plan: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles("SUPER_ADMIN", "SUPPORT_AGENT", "COMPLIANCE_AUDITOR")),
):
    query = supabase.table("organizations").select("*")
    if status_filter and status_filter != "ALL":
        query = query.eq("status", status_filter)
    if plan and plan != "ALL":
        query = query.eq("subscription_plan", plan)

    rows = query.order("created_at", desc=True).execute().data or []
    st_rows = supabase.table("stations").select("dealer_id").execute().data or []
    live_station_counts = Counter(s.get("dealer_id") for s in st_rows if s.get("dealer_id"))
    items = [
        {**_serialize_org(r), "stationCount": live_station_counts.get(r["id"], 0)}
        for r in rows
    ]

    if search and search.strip():
        q = search.strip().lower()
        items = [
            o
            for o in items
            if q in o["name"].lower()
            or q in o["contactPerson"].lower()
            or q in o["city"].lower()
            or q in o["email"].lower()
        ]
    return items


@router.get("/organizations/{org_id}")
def get_organization_by_id(
    org_id: str,
    _user: Dict[str, Any] = Depends(require_roles("SUPER_ADMIN", "SUPPORT_AGENT", "COMPLIANCE_AUDITOR")),
):
    rows = supabase.table("organizations").select("*").eq("id", org_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Organization not found.")
    return _serialize_org(rows[0])


@router.post("/organizations", status_code=status.HTTP_201_CREATED)
def create_organization(
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("SUPER_ADMIN")),
):
    now_iso = datetime.now(timezone.utc).isoformat()
    ts = int(datetime.now(timezone.utc).timestamp() * 1000)
    plan = body.get("subscriptionPlan") or "Growth"
    row = {
        "id": f"org-{ts}",
        "name": str(body["name"]).strip(),
        "legal_name": str(body.get("legalName") or body["name"]).strip(),
        "contact_person": str(body["contactPerson"]).strip(),
        "email": str(body["email"]).strip(),
        "phone": str(body.get("phone") or "").strip(),
        "status": body.get("status") or "Active",
        "subscription_plan": plan,
        "subscription_status": "Trial" if body.get("status") == "Trial" else "Active",
        "address": str(body.get("address") or "").strip(),
        "city": str(body.get("city") or "").strip(),
        "state": str(body.get("state") or "").strip(),
        "country": str(body.get("country") or "India").strip(),
        "timezone": body.get("timezone") or "Asia/Kolkata",
        "enabled_features": ["shifts", "meter_readings", "lubricants"],
        "created_at": now_iso,
        "last_activity_at": now_iso,
    }
    inserted = supabase.table("organizations").insert(row).execute().data
    return _serialize_org(inserted[0])


@router.put("/organizations/{org_id}")
def update_organization(
    org_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("SUPER_ADMIN")),
):
    rows = supabase.table("organizations").select("*").eq("id", org_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Organization not found.")
    cur = rows[0]

    updates = {
        "name": body.get("name", cur["name"]),
        "legal_name": body.get("legalName", cur["legal_name"]),
        "contact_person": body.get("contactPerson", cur["contact_person"]),
        "email": body.get("email", cur["email"]),
        "phone": body.get("phone", cur["phone"]),
        "status": body.get("status", cur["status"]),
        "subscription_plan": body.get("subscriptionPlan", cur["subscription_plan"]),
        "address": body.get("address", cur["address"]),
        "city": body.get("city", cur["city"]),
        "state": body.get("state", cur["state"]),
        "country": body.get("country", cur["country"]),
        "timezone": body.get("timezone", cur["timezone"]),
        "last_activity_at": datetime.now(timezone.utc).isoformat(),
    }
    updated = supabase.table("organizations").update(updates).eq("id", org_id).execute().data
    return _serialize_org(updated[0])


@router.patch("/organizations/{org_id}/status")
def set_organization_status(
    org_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("SUPER_ADMIN")),
):
    rows = supabase.table("organizations").select("id").eq("id", org_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Organization not found.")

    st = str(body.get("status") or "Active")
    sub_status = "Suspended" if st == "Suspended" else ("Trial" if st == "Trial" else "Active")
    updated = (
        supabase.table("organizations")
        .update({"status": st, "subscription_status": sub_status, "last_activity_at": datetime.now(timezone.utc).isoformat()})
        .eq("id", org_id)
        .execute()
        .data[0]
    )
    return _serialize_org(updated)


@router.get("/stations")
def get_platform_stations(
    search: Optional[str] = Query(default=None),
    organizationId: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    city: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles("SUPER_ADMIN", "SUPPORT_AGENT", "COMPLIANCE_AUDITOR")),
):
    stations = supabase.table("stations").select("*").execute().data or []
    orgs = supabase.table("organizations").select("id, name").execute().data or []
    users = supabase.table("users").select("role, station_ids, assigned_stations").execute().data or []
    org_names = {o["id"]: o["name"] for o in orgs}

    items = []
    for s in stations:
        sid = s["id"]
        assigned_mgrs = sum(
            1
            for u in users
            if u.get("role") == "STATION_MANAGER" and sid in (u.get("station_ids") or u.get("assigned_stations") or [])
        )
        assigned_ops = sum(
            1
            for u in users
            if u.get("role") == "PUMP_OPERATOR" and sid in (u.get("station_ids") or u.get("assigned_stations") or [])
        )
        items.append(
            {
                "id": sid,
                "code": s["code"],
                "name": s["name"],
                "organizationId": s.get("dealer_id") or "dealer-01",
                "organizationName": org_names.get(s.get("dealer_id") or "dealer-01", s.get("dealer_name") or "Highway Super Fuels Group"),
                "city": s.get("city") or "",
                "state": s.get("state") or "",
                "status": s.get("status") or "Active",
                "operatingStatus": s.get("operating_status") or "Open",
                "dispenserCount": int(s.get("dispenser_count") or 0),
                "nozzleCount": int(s.get("nozzle_count") or 0),
                "tankCount": int(s.get("tank_count") or 0),
                "assignedManagersCount": assigned_mgrs,
                "assignedAttendantsCount": assigned_ops,
                "createdAt": s.get("created_at"),
                "lastActivityAt": s.get("updated_at") or s.get("created_at"),
            }
        )

    if organizationId and organizationId != "ALL":
        items = [s for s in items if s["organizationId"] == organizationId]
    if status_filter and status_filter != "ALL":
        items = [s for s in items if s["status"] == status_filter]
    if city and city.strip():
        c = city.strip().lower()
        items = [s for s in items if c in s["city"].lower()]
    if search and search.strip():
        q = search.strip().lower()
        items = [
            s
            for s in items
            if q in s["name"].lower() or q in s["code"].lower() or q in s["city"].lower() or q in s["organizationName"].lower()
        ]
    return items


@router.get("/users")
def get_platform_users(
    search: Optional[str] = Query(default=None),
    organizationId: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    _user: Dict[str, Any] = Depends(require_roles("SUPER_ADMIN", "SUPPORT_AGENT", "COMPLIANCE_AUDITOR")),
):
    users = supabase.table("users").select("*").execute().data or []
    orgs = supabase.table("organizations").select("id, name").execute().data or []
    stations = supabase.table("stations").select("id, name").execute().data or []
    org_names = {o["id"]: o["name"] for o in orgs}
    station_names_map = {s["id"]: s["name"] for s in stations}

    items = []
    for u in users:
        sids = u.get("station_ids") or u.get("assigned_stations") or []
        org_id = u.get("dealer_id") or "dealer-01"
        items.append(
            {
                "id": u["id"],
                "name": u.get("full_name") or u.get("name") or "",
                "email": u.get("email") or "",
                "phone": u.get("phone") or "",
                "role": u["role"],
                "organizationId": org_id,
                "organizationName": org_names.get(org_id, "Highway Super Fuels Group"),
                "stationIds": sids,
                "stationNames": [station_names_map.get(sid, sid) for sid in sids],
                "status": u.get("status") or "Active",
                "lastLoginAt": u.get("last_active_at") or u.get("created_at"),
                "createdAt": u.get("created_at"),
            }
        )

    if organizationId and organizationId != "ALL":
        items = [u for u in items if u["organizationId"] == organizationId]
    if role and role != "ALL":
        items = [u for u in items if u["role"] == role]
    if status_filter and status_filter != "ALL":
        items = [u for u in items if u["status"] == status_filter]
    if search and search.strip():
        q = search.strip().lower()
        items = [u for u in items if q in u["name"].lower() or q in u["email"].lower() or q in u["organizationName"].lower()]
    return items


@router.patch("/users/{user_id}/status")
def set_platform_user_status(
    user_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("SUPER_ADMIN")),
):
    rows = supabase.table("users").select("*").eq("id", user_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="User not found.")

    st = str(body.get("status") or "Active")
    updated = (
        supabase.table("users")
        .update({"status": st, "updated_at": datetime.now(timezone.utc).isoformat()})
        .eq("id", user_id)
        .execute()
        .data[0]
    )
    orgs = supabase.table("organizations").select("id, name").execute().data or []
    stations = supabase.table("stations").select("id, name").execute().data or []
    org_names = {o["id"]: o["name"] for o in orgs}
    station_names_map = {s["id"]: s["name"] for s in stations}
    sids = updated.get("station_ids") or updated.get("assigned_stations") or []
    org_id = updated.get("dealer_id") or "dealer-01"
    return {
        "id": updated["id"],
        "name": updated.get("full_name") or updated.get("name") or "",
        "email": updated.get("email") or "",
        "phone": updated.get("phone") or "",
        "role": updated["role"],
        "organizationId": org_id,
        "organizationName": org_names.get(org_id, "Highway Super Fuels Group"),
        "stationIds": sids,
        "stationNames": [station_names_map.get(sid, sid) for sid in sids],
        "status": updated["status"],
        "lastLoginAt": updated.get("last_active_at") or updated.get("created_at"),
        "createdAt": updated.get("created_at"),
    }


@router.get("/plans")
@cached_read(15)
def get_plans(_user: Dict[str, Any] = Depends(require_roles("SUPER_ADMIN", "SUPPORT_AGENT", "COMPLIANCE_AUDITOR"))):
    rows = supabase.table("subscription_plans").select("*").order("price_per_month").execute().data or []
    return [_serialize_plan(r) for r in rows]


@router.get("/subscriptions")
@cached_read(15)
def get_subscriptions(_user: Dict[str, Any] = Depends(require_roles("SUPER_ADMIN", "SUPPORT_AGENT", "COMPLIANCE_AUDITOR"))):
    rows = supabase.table("organization_subscriptions").select("*").execute().data or []
    st_rows = supabase.table("stations").select("dealer_id").execute().data or []
    u_rows = supabase.table("users").select("dealer_id").execute().data or []
    station_counts = Counter(s.get("dealer_id") for s in st_rows if s.get("dealer_id"))
    user_counts = Counter(u.get("dealer_id") for u in u_rows if u.get("dealer_id"))
    return [
        {
            **_serialize_subscription(r),
            "currentStationsCount": station_counts.get(r.get("organization_id"), 0),
            "currentUsersCount": user_counts.get(r.get("organization_id"), 0),
        }
        for r in rows
    ]


@router.post("/organizations/{org_id}/subscription")
def change_organization_subscription(
    org_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("SUPER_ADMIN")),
):
    plan_id = body.get("planId")
    plans = supabase.table("subscription_plans").select("*").eq("id", plan_id).limit(1).execute().data or []
    if not plans:
        raise HTTPException(status_code=404, detail="Target plan not found.")
    plan = plans[0]

    orgs = supabase.table("organizations").select("*").eq("id", org_id).limit(1).execute().data or []
    if not orgs:
        raise HTTPException(status_code=404, detail="Organization not found.")
    org = orgs[0]

    supabase.table("organizations").update({"subscription_plan": plan["name"]}).eq("id", org_id).execute()

    subs = supabase.table("organization_subscriptions").select("*").eq("organization_id", org_id).limit(1).execute().data or []
    now_iso = datetime.now(timezone.utc).isoformat()
    if subs:
        updated = (
            supabase.table("organization_subscriptions")
            .update(
                {
                    "plan_id": plan["id"],
                    "plan_name": plan["name"],
                    "amount": plan["price_per_month"],
                    "max_stations": plan["max_stations"],
                    "max_users": plan["max_users"],
                }
            )
            .eq("id", subs[0]["id"])
            .execute()
            .data[0]
        )
        return _serialize_subscription(updated)

    new_sub = {
        "id": f"sub-{int(datetime.now(timezone.utc).timestamp() * 1000)}",
        "organization_id": org_id,
        "organization_name": org["name"],
        "plan_id": plan["id"],
        "plan_name": plan["name"],
        "status": "Active",
        "amount": plan["price_per_month"],
        "billing_interval": plan.get("billing_interval") or "MONTHLY",
        "start_date": now_iso,
        "current_stations_count": org.get("station_count") or 0,
        "max_stations": plan["max_stations"],
        "current_users_count": org.get("user_count") or 0,
        "max_users": plan["max_users"],
        "auto_renew": True,
    }
    inserted = supabase.table("organization_subscriptions").insert(new_sub).execute().data[0]
    return _serialize_subscription(inserted)


@router.get("/my-features")
def get_my_features(current_user: Dict[str, Any] = Depends(get_current_user)):
    """Return disabled feature keys for the current user's organization."""
    if current_user.get("role") == "SUPER_ADMIN":
        return {"disabledFeatures": []}

    feat_rows = supabase.table("platform_features").select("key, global_status").execute().data or []
    all_keys = {r["key"] for r in feat_rows if r.get("key")}
    disabled = {r["key"] for r in feat_rows if r.get("global_status") == "DISABLED" and r.get("key")}

    dealer_id = current_user.get("dealer_id")
    if dealer_id:
        orgs = supabase.table("organizations").select("enabled_features").eq("id", dealer_id).limit(1).execute().data or []
        if orgs and isinstance(orgs[0].get("enabled_features"), list):
            org_enabled = set(orgs[0]["enabled_features"])
            disabled |= (all_keys - org_enabled)

    return {"disabledFeatures": sorted(disabled)}


@router.get("/features")
@cached_read(15)
def get_features(_user: Dict[str, Any] = Depends(require_roles("SUPER_ADMIN", "SUPPORT_AGENT", "COMPLIANCE_AUDITOR"))):
    rows = supabase.table("platform_features").select("*").order("category").execute().data or []
    return [_serialize_feature(r) for r in rows]


@router.patch("/features/{feature_key}/global")
def update_global_feature(
    feature_key: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("SUPER_ADMIN")),
):
    rows = supabase.table("platform_features").select("*").eq("key", feature_key).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Feature not found.")

    updated = (
        supabase.table("platform_features")
        .update({"global_status": body["status"], "updated_at": datetime.now(timezone.utc).isoformat()})
        .eq("key", feature_key)
        .execute()
        .data[0]
    )
    return _serialize_feature(updated)


@router.patch("/organizations/{org_id}/features/{feature_key}")
def toggle_organization_feature(
    org_id: str,
    feature_key: str,
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("SUPER_ADMIN")),
):
    orgs = supabase.table("organizations").select("*").eq("id", org_id).limit(1).execute().data or []
    if not orgs:
        raise HTTPException(status_code=404, detail="Organization not found.")
    org = orgs[0]

    enabled = bool(body.get("enabled", True))
    features = list(org.get("enabled_features") or [])
    if enabled and feature_key not in features:
        features.append(feature_key)
    elif not enabled and feature_key in features:
        features.remove(feature_key)

    now_iso = datetime.now(timezone.utc).isoformat()
    supabase.table("organization_feature_overrides").upsert(
        {
            "organization_id": org_id,
            "feature_key": feature_key,
            "enabled": enabled,
            "updated_at": now_iso,
            "updated_by": current_user["id"],
        },
        on_conflict="organization_id,feature_key",
    ).execute()

    updated = supabase.table("organizations").update({"enabled_features": features}).eq("id", org_id).execute().data[0]
    return _serialize_org(updated)


@router.get("/support")
def get_support_issues(
    search: Optional[str] = Query(default=None),
    organizationId: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    priority: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles("SUPER_ADMIN", "SUPPORT_AGENT", "COMPLIANCE_AUDITOR")),
):
    query = supabase.table("support_issues").select("*")
    if organizationId and organizationId != "ALL":
        query = query.eq("organization_id", organizationId)
    if status_filter and status_filter != "ALL":
        query = query.eq("status", status_filter)
    if priority and priority != "ALL":
        query = query.eq("priority", priority)
    if category and category != "ALL":
        query = query.eq("category", category)

    rows = query.order("created_at", desc=True).execute().data or []
    items = [_serialize_support_issue(r) for r in rows]

    if search and search.strip():
        q = search.strip().lower()
        items = [
            t
            for t in items
            if q in t["subject"].lower() or q in t["organizationName"].lower() or q in t["id"].lower()
        ]
    return items


@router.patch("/support/{issue_id}")
def update_support_issue(
    issue_id: str,
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("SUPER_ADMIN", "SUPPORT_AGENT")),
):
    rows = supabase.table("support_issues").select("*").eq("id", issue_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Ticket not found.")
    ticket = rows[0]

    now_iso = datetime.now(timezone.utc).isoformat()
    notes = list(ticket.get("internal_notes") or [])
    note_text = str(body.get("note") or "").strip()
    if note_text:
        notes.insert(
            0,
            {
                "id": f"note-{int(datetime.now(timezone.utc).timestamp() * 1000)}",
                "author": current_user.get("full_name") or "Control Admin",
                "text": note_text,
                "createdAt": now_iso,
            },
        )

    updates: Dict[str, Any] = {
        "status": body["status"],
        "internal_notes": notes,
        "updated_at": now_iso,
    }
    if body.get("assignedTo"):
        updates["assigned_to"] = body["assignedTo"]

    updated = supabase.table("support_issues").update(updates).eq("id", issue_id).execute().data[0]
    return _serialize_support_issue(updated)


@router.get("/audit-logs")
def get_platform_audit_logs(
    organizationId: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles("SUPER_ADMIN", "SUPPORT_AGENT", "COMPLIANCE_AUDITOR")),
):
    orgs = supabase.table("organizations").select("id, name").execute().data or []
    org_names = {o["id"]: o["name"] for o in orgs}

    query = supabase.table("audit_logs").select("*")
    if organizationId and organizationId != "ALL":
        query = query.eq("dealer_id", organizationId)
    rows = query.order("performed_at", desc=True).execute().data or []
    items = [_serialize_platform_audit(r, org_names) for r in rows]

    if action and action != "ALL":
        items = [l for l in items if action.lower() in l["action"].lower()]
    if search and search.strip():
        q = search.strip().lower()
        items = [
            l
            for l in items
            if q in l["action"].lower()
            or q in l["actor"].lower()
            or q in l["details"].lower()
            or q in l["organizationName"].lower()
        ]
    return items
