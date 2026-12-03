from typing import List, Literal, Optional
from app.schemas.common import BunkOSStatus, CamelModel, UserRole, WebRole


# --- Zones (Multi-Tenant Hierarchy) ---
class ZoneSchema(CamelModel):
    id: str
    organizationId: str
    name: str
    code: str
    state: Optional[str] = None
    region: Optional[str] = None
    status: BunkOSStatus
    createdAt: str
    updatedAt: str


class ZoneFormData(CamelModel):
    name: str
    code: str
    state: Optional[str] = None
    region: Optional[str] = None
    status: BunkOSStatus = "Active"


# --- Stations ---
class FuelStationSummary(CamelModel):
    id: str
    name: str
    code: str
    location: str
    dealerId: str
    dealerName: str
    status: BunkOSStatus
    dispenserCount: int
    nozzleCount: int
    tankCount: int


class FuelStation(CamelModel):
    id: str
    name: str
    code: str
    dealerId: str
    dealerName: Optional[str] = None
    zoneId: Optional[str] = None
    status: BunkOSStatus
    operatingStatus: Literal["Open", "Closed", "Maintenance"]
    address: str
    city: str
    state: str
    postalCode: str
    phone: str
    email: Optional[str] = None
    timezone: str
    dispenserCount: int
    nozzleCount: int
    tankCount: int
    createdAt: str
    updatedAt: str


class StationFormData(CamelModel):
    name: str
    code: str
    address: str
    city: str
    state: str
    postalCode: str
    phone: str
    email: Optional[str] = None
    zoneId: Optional[str] = None
    operatingStatus: Optional[Literal["Open", "Closed", "Maintenance"]] = "Open"
    status: Optional[BunkOSStatus] = "Active"


class StationSummaryMetrics(CamelModel):
    totalStations: int
    activeStations: int
    inactiveStations: int
    totalDispensers: int
    totalTanks: int


# --- Users ---
class ManagedUser(CamelModel):
    id: str
    dealerId: str
    name: str
    fullName: Optional[str] = None
    email: str
    phone: str
    role: WebRole
    status: Literal["Active", "Inactive"]
    stationIds: List[str]
    stationNames: Optional[List[str]] = None
    createdAt: str
    updatedAt: str
    lastActiveAt: Optional[str] = None
    avatarUrl: Optional[str] = None


class UserFormData(CamelModel):
    name: str
    email: str
    phone: str
    role: WebRole
    stationIds: List[str]
    status: Literal["Active", "Inactive"]
    password: Optional[str] = None


class UserStatusPayload(CamelModel):
    status: Literal["Active", "Inactive"]


class UserSummaryMetrics(CamelModel):
    totalUsers: int
    activeUsers: int
    stationManagers: int
    pumpAttendants: int


# --- Control Plane ---
OrganizationStatus = Literal["Active", "Trial", "Suspended", "Inactive"]
SubscriptionStatus = Literal["Trial", "Active", "Past Due", "Suspended", "Cancelled", "Expired"]
PlanBillingInterval = Literal["MONTHLY", "ANNUAL"]


class Organization(CamelModel):
    id: str
    name: str
    legalName: str
    contactPerson: str
    email: str
    phone: str
    status: OrganizationStatus
    subscriptionPlan: Literal["Starter", "Growth", "Enterprise"]
    subscriptionStatus: Literal["Trial", "Active", "Past Due", "Suspended", "Cancelled"]
    subscriptionRenewalDate: str
    stationCount: int
    userCount: int
    activeUsersCount: int
    address: str
    city: str
    state: str
    country: str
    timezone: str
    createdAt: str
    lastActivityAt: str
    enabledFeatures: List[str]


class OrganizationFormData(CamelModel):
    name: str
    legalName: str
    contactPerson: str
    email: str
    phone: str
    address: str
    city: str
    state: str
    country: str
    timezone: str
    subscriptionPlan: Literal["Starter", "Growth", "Enterprise"]
    status: OrganizationStatus


class OrganizationStatusPayload(CamelModel):
    status: OrganizationStatus


class PlatformStation(CamelModel):
    id: str
    code: str
    name: str
    organizationId: str
    organizationName: str
    city: str
    state: str
    status: BunkOSStatus
    operatingStatus: Literal["Open", "Closed", "Maintenance"]
    dispenserCount: int
    nozzleCount: int
    tankCount: int
    assignedManagersCount: int
    assignedAttendantsCount: int
    createdAt: str
    lastActivityAt: str


class PlatformUser(CamelModel):
    id: str
    name: str
    email: str
    phone: str
    role: UserRole
    organizationId: str
    organizationName: str
    stationIds: List[str]
    stationNames: List[str]
    status: Literal["Active", "Inactive", "Suspended"]
    lastLoginAt: str
    createdAt: str


class PlatformUserStatusPayload(CamelModel):
    status: Literal["Active", "Inactive", "Suspended"]


class SubscriptionPlan(CamelModel):
    id: str
    name: str
    code: Literal["starter", "growth", "enterprise"]
    description: str
    pricePerMonth: float
    billingInterval: PlanBillingInterval
    maxStations: int
    maxUsers: int
    status: Literal["Active", "Inactive", "Archived"]
    features: List[str]
    subscriberCount: int


class OrganizationSubscription(CamelModel):
    id: str
    organizationId: str
    organizationName: str
    planId: str
    planName: str
    status: SubscriptionStatus
    amount: float
    billingInterval: PlanBillingInterval
    startDate: str
    renewalDate: str
    currentStationsCount: int
    maxStations: int
    currentUsersCount: int
    maxUsers: int
    autoRenew: bool


class ChangeSubscriptionPayload(CamelModel):
    planId: str


class PlatformFeature(CamelModel):
    id: str
    key: str
    name: str
    category: Literal[
        "Operations",
        "Sales",
        "Inventory",
        "Reports",
        "Analytics",
        "Compliance",
        "Maintenance",
        "Credit",
        "Notifications",
    ]
    description: str
    globalStatus: Literal["ENABLED", "DISABLED", "BETA"]
    enabledOrgCount: int
    tierRequirement: Literal["Starter", "Growth", "Enterprise"]
    updatedAt: str


class FeatureStatusPayload(CamelModel):
    status: Literal["ENABLED", "DISABLED", "BETA"]


class FeatureTogglePayload(CamelModel):
    enabled: bool


class SupportInternalNote(CamelModel):
    id: str
    author: str
    text: str
    createdAt: str


SupportPriority = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
SupportStatus = Literal["OPEN", "IN_PROGRESS", "WAITING", "RESOLVED", "CLOSED"]
SupportCategory = Literal["BILLING", "CONNECTIVITY", "INTEGRATION", "HARDWARE", "ACCESS", "GENERAL"]


class SupportIssue(CamelModel):
    id: str
    organizationId: str
    organizationName: str
    stationId: Optional[str] = None
    stationName: Optional[str] = None
    reportedBy: str
    reportedByEmail: str
    category: SupportCategory
    priority: SupportPriority
    status: SupportStatus
    subject: str
    description: str
    assignedTo: Optional[str] = None
    internalNotes: Optional[List[SupportInternalNote]] = None
    createdAt: str
    updatedAt: str


class SupportIssueUpdatePayload(CamelModel):
    status: SupportStatus
    assignedTo: Optional[str] = None
    note: Optional[str] = None


class PlatformAuditLog(CamelModel):
    id: str
    timestamp: str
    actor: str
    actorEmail: str
    actorRole: str
    action: str
    organizationId: Optional[str] = None
    organizationName: Optional[str] = None
    resource: str
    resourceId: str
    result: Literal["SUCCESS", "FAILED", "DENIED"]
    ipAddress: str
    details: str
