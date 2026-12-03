from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict

BunkOSStatus = Literal[
    "Active",
    "Inactive",
    "Pending",
    "Approved",
    "Rejected",
    "Completed",
    "Failed",
    "Warning",
    "Expired",
    "Overdue",
    "In Progress",
]

AppPlane = Literal["WEB", "CONTROL"]
WebRole = Literal["DEALER_OWNER", "STATION_MANAGER", "PUMP_OPERATOR"]
ControlRole = Literal["SUPER_ADMIN", "SUPPORT_AGENT", "COMPLIANCE_AUDITOR"]
UserRole = Literal[
    "DEALER_OWNER",
    "STATION_MANAGER",
    "PUMP_OPERATOR",
    "SUPER_ADMIN",
    "SUPPORT_AGENT",
    "COMPLIANCE_AUDITOR",
]


class CamelModel(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class FuelTypeRef(CamelModel):
    id: str
    name: str
    code: str
    badgeVariant: Literal["petrol", "diesel", "premium", "cng", "lpg"]


class StatusUpdatePayload(CamelModel):
    status: BunkOSStatus


class MessageResponse(CamelModel):
    success: bool = True
    message: str


class HealthResponse(CamelModel):
    status: str
    service: str
    version: str
    database: str
    supabaseConfigured: bool
    timestamp: str
