from typing import Dict, List, Literal, Optional
from app.schemas.common import CamelModel, FuelTypeRef


# --- Fuel Prices ---
class FuelPrice(CamelModel):
    id: str
    stationId: str
    fuelType: FuelTypeRef
    unit: Literal["Litres", "KG"]
    currentPrice: float
    previousPrice: float
    priceChange: float
    effectiveFrom: str
    updatedBy: str
    updatedByName: str
    referenceNote: Optional[str] = None
    updatedAt: str


class FuelPriceRevision(CamelModel):
    id: str
    stationId: str
    fuelType: FuelTypeRef
    unit: Literal["Litres", "KG"]
    oldPrice: float
    newPrice: float
    changeAmount: float
    changePercent: float
    effectiveFrom: str
    updatedBy: str
    updatedByName: str
    reason: str
    createdAt: str


class FuelPriceUpdateItem(CamelModel):
    fuelTypeId: str
    newPrice: float


class FuelPriceUpdateFormData(CamelModel):
    stationId: str
    effectiveFrom: str
    reason: str
    updatedBy: Optional[str] = None
    updatedByName: Optional[str] = None
    updates: List[FuelPriceUpdateItem]


# --- Shifts ---
ShiftStatus = Literal[
    "Scheduled",
    "Open",
    "Submitted",
    "Under Verification",
    "Verified",
    "Closed",
    "Cancelled",
]


class Shift(CamelModel):
    id: str
    stationId: str
    shiftCode: str
    name: str
    shiftDate: str
    startTime: str
    endTime: str
    status: ShiftStatus
    managerId: str
    attendantIds: List[str]
    notes: Optional[str] = None
    createdAt: str
    updatedAt: str
    startedAt: Optional[str] = None
    submittedAt: Optional[str] = None
    verifiedAt: Optional[str] = None
    closedAt: Optional[str] = None
    cancelledAt: Optional[str] = None


class ShiftFormData(CamelModel):
    stationId: str
    name: str
    shiftDate: str
    startTime: str
    endTime: str
    managerId: Optional[str] = None
    attendantIds: List[str]
    notes: Optional[str] = None


class ShiftActionNotesPayload(CamelModel):
    notes: Optional[str] = None
    reason: Optional[str] = None


class ShiftSummaryMetrics(CamelModel):
    totalShifts: int
    openShifts: int
    pendingVerification: int
    closedShifts: int
    scheduledShifts: int


# --- Meter Readings ---
MeterReadingStatus = Literal["Draft", "Submitted", "Under Verification", "Verified", "Returned"]
MeterReadingType = Literal["OPENING", "CLOSING"]


class MeterReading(CamelModel):
    id: str
    stationId: str
    shiftId: str
    dispenserId: str
    nozzleId: str
    readingType: MeterReadingType
    readingValue: float
    recordedAt: str
    recordedBy: str
    status: MeterReadingStatus
    verifiedBy: Optional[str] = None
    verifiedAt: Optional[str] = None
    notes: Optional[str] = None
    returnReason: Optional[str] = None
    createdAt: str
    updatedAt: str


class MeterReadingEntryInput(CamelModel):
    dispenserId: str
    nozzleId: str
    readingValue: float
    notes: Optional[str] = None


class ShiftMeterReadingsFormData(CamelModel):
    stationId: str
    shiftId: str
    readingType: MeterReadingType
    recordedBy: Optional[str] = None
    status: Literal["Draft", "Submitted"]
    entries: List[MeterReadingEntryInput]


class MeterReadingActionPayload(CamelModel):
    readingType: MeterReadingType
    notes: Optional[str] = None
    reason: Optional[str] = None


class MeterReadingSummaryMetrics(CamelModel):
    totalReadings: int
    pendingVerification: int
    verified: int
    returned: int
    openingReadings: int
    closingReadings: int


# --- Fuel Dispensing ---
FuelDispensingStatus = Literal["Draft", "Submitted", "Under Review", "Reviewed"]


class FuelDispensingRecord(CamelModel):
    id: str
    stationId: str
    shiftId: str
    dispenserId: str
    nozzleId: str
    fuelType: FuelTypeRef
    openingMeterReadingId: Optional[str] = None
    closingMeterReadingId: Optional[str] = None
    openingReadingValue: Optional[float] = None
    closingReadingValue: Optional[float] = None
    dispensedQuantity: Optional[float] = None
    unit: Literal["Litres", "KG"]
    ratePerUnit: Optional[float] = None
    grossAmount: Optional[float] = None
    recordedBy: str
    recordedAt: str
    status: FuelDispensingStatus
    reviewedBy: Optional[str] = None
    reviewedAt: Optional[str] = None
    notes: Optional[str] = None
    reviewNotes: Optional[str] = None
    createdAt: str
    updatedAt: str


class FuelDispensingFormData(CamelModel):
    stationId: str
    shiftId: str
    dispenserId: str
    nozzleId: str
    fuelTypeId: str
    openingReadingValue: Optional[float] = None
    closingReadingValue: Optional[float] = None
    dispensedQuantity: Optional[float] = None
    unit: Literal["Litres", "KG"] = "Litres"
    ratePerUnit: Optional[float] = None
    notes: Optional[str] = None
    status: Literal["Draft", "Submitted"] = "Submitted"


class FuelDispensingReviewPayload(CamelModel):
    reviewNotes: Optional[str] = None


class FuelDispensingSummaryMetrics(CamelModel):
    totalRecords: int
    submitted: int
    underReview: int
    reviewed: int
    draft: int
    totalDispensedVolume: float


# --- Sales & Payment Reconciliation ---
PaymentMethod = Literal["CASH", "UPI", "CARD", "OTHER"]
SalesReconciliationStatus = Literal["Draft", "Submitted", "Under Reconciliation", "Reconciled", "Returned"]


class PaymentBreakdownItem(CamelModel):
    method: PaymentMethod
    amount: float
    transactionCount: Optional[int] = None
    transactionRef: Optional[str] = None
    notes: Optional[str] = None


class SaleRecord(CamelModel):
    id: str
    stationId: str
    shiftId: str
    fuelType: FuelTypeRef
    dispenserId: Optional[str] = None
    nozzleId: Optional[str] = None
    fuelDispensingRecordId: Optional[str] = None
    quantity: float
    unit: Literal["Litres", "KG"]
    ratePerUnit: float
    amount: float
    paymentMethod: PaymentMethod
    recordedBy: str
    recordedAt: str
    status: SalesReconciliationStatus
    notes: Optional[str] = None
    createdAt: str
    updatedAt: str


class PaymentReconciliation(CamelModel):
    id: str
    stationId: str
    shiftId: str
    expectedAmount: float
    recordedAmount: float
    variance: float
    paymentBreakdown: List[PaymentBreakdownItem]
    salesRecordIds: List[str]
    status: SalesReconciliationStatus
    recordedBy: str
    reconciledBy: Optional[str] = None
    reconciledAt: Optional[str] = None
    returnReason: Optional[str] = None
    notes: Optional[str] = None
    createdAt: str
    updatedAt: str


class SalesFormData(CamelModel):
    stationId: str
    shiftId: str
    cashAmount: float
    upiAmount: float
    cardAmount: float
    otherAmount: Optional[float] = 0
    notes: Optional[str] = None
    status: Literal["Draft", "Submitted"]
    attachments: Optional[Dict[str, Optional[str]]] = None


class SalesSummaryMetrics(CamelModel):
    totalSalesAmount: float
    totalCollectedAmount: float
    totalVariance: float
    pendingReconciliation: int
    reconciled: int
    returned: int
    varianceCases: int


# --- Inventory ---
StockStatus = Literal["Normal", "Low", "Critical", "Unavailable"]
InventoryMovementType = Literal["RECEIPT", "DISPENSING", "ADJUSTMENT"]
AdjustmentStatus = Literal["Pending", "Approved", "Rejected"]
AdjustmentReason = Literal[
    "DENSITY_VARIATION",
    "TEMPERATURE_EXPANSION",
    "TANK_CLEANING",
    "CALIBRATION_TESTING",
    "LEAKAGE_DRAIN",
    "SURVEY_AUDIT_CORRECTION",
    "OTHER",
]


class FuelInventory(CamelModel):
    id: str
    stationId: str
    tankId: str
    fuelType: FuelTypeRef
    openingStock: float
    fuelReceived: float
    fuelDispensed: float
    adjustments: float
    closingStock: float
    tankCapacity: float
    availableCapacity: float
    stockLevelPercentage: float
    stockStatus: StockStatus
    lastUpdatedAt: str
    createdAt: str
    updatedAt: str


class InventoryMovement(CamelModel):
    id: str
    stationId: str
    tankId: str
    fuelType: FuelTypeRef
    movementType: InventoryMovementType
    quantity: float
    unit: Literal["Litres", "KG"]
    referenceType: Optional[
        Literal["FUEL_RECEIPT", "FUEL_DISPENSING", "SHIFT", "MANUAL_ADJUSTMENT"]
    ] = None
    referenceId: Optional[str] = None
    reason: Optional[str] = None
    notes: Optional[str] = None
    recordedBy: str
    recordedAt: str
    status: Literal["Completed", "Pending", "Approved", "Rejected"]
    createdAt: str


class InventoryAdjustmentRequest(CamelModel):
    id: str
    stationId: str
    tankId: str
    fuelType: FuelTypeRef
    adjustmentQuantity: float
    reason: AdjustmentReason
    notes: str
    status: AdjustmentStatus
    requestedBy: str
    requestedAt: str
    reviewedBy: Optional[str] = None
    reviewedAt: Optional[str] = None
    reviewNotes: Optional[str] = None
    createdAt: str


class InventoryAdjustmentFormData(CamelModel):
    stationId: str
    tankId: str
    adjustmentQuantity: float
    reason: AdjustmentReason
    notes: str


class InventorySummaryMetrics(CamelModel):
    totalFuelStock: float
    totalCapacity: float
    totalFuelReceived: float
    totalFuelDispensed: float
    lowStockTanksCount: int
    criticalStockTanksCount: int
    pendingAdjustmentsCount: int


# --- Fuel Receipts ---
FuelReceiptStatus = Literal[
    "Draft", "Received", "Under Verification", "Verified", "Discrepancy", "Returned"
]


class FuelReceipt(CamelModel):
    id: str
    stationId: str
    supplierId: str
    supplierName: str
    supplierCode: str
    deliveryNumber: str
    tankerNumber: str
    driverName: Optional[str] = None
    deliveryDate: str
    receivingTankId: str
    fuelType: FuelTypeRef
    expectedQuantity: float
    receivedQuantity: float
    unit: Literal["Litres", "KG"]
    variance: float
    status: FuelReceiptStatus
    receivedBy: str
    verifiedBy: Optional[str] = None
    verifiedAt: Optional[str] = None
    returnedBy: Optional[str] = None
    returnedAt: Optional[str] = None
    returnReason: Optional[str] = None
    discrepancyReason: Optional[str] = None
    notes: Optional[str] = None
    createdAt: str
    updatedAt: str


class FuelReceiptFormData(CamelModel):
    stationId: str
    supplierId: str
    deliveryNumber: str
    tankerNumber: str
    driverName: Optional[str] = None
    deliveryDate: str
    receivingTankId: str
    expectedQuantity: float
    receivedQuantity: float
    notes: Optional[str] = None


class FuelReceiptDiscrepancyData(CamelModel):
    discrepancyReason: str
    notes: Optional[str] = None


class FuelReceiptVerificationData(CamelModel):
    action: Literal["verify", "return"]
    returnReason: Optional[str] = None


class FuelReceiptSummaryMetrics(CamelModel):
    totalDeliveries: int
    totalFuelReceived: float
    pendingVerification: int
    discrepancyDeliveries: int
    verifiedDeliveries: int


# --- Dip Readings ---
DipReadingType = Literal["OPENING", "CLOSING", "INTERMEDIATE"]
DipVarianceStatus = Literal["Normal", "Warning", "Critical"]


class DipReading(CamelModel):
    id: str
    stationId: str
    tankId: str
    tankNumber: str
    tankName: str
    fuelType: FuelTypeRef
    readingDate: str
    readingType: DipReadingType
    dipLevelCm: float
    waterLevelMm: float
    temperatureC: Optional[float] = None
    densityObserved: Optional[float] = None
    measuredVolumeLitres: float
    bookStockLitres: float
    varianceLitres: float
    variancePercent: float
    varianceStatus: DipVarianceStatus
    recordedBy: str
    recordedByName: Optional[str] = None
    recordedAt: str
    notes: Optional[str] = None
    createdAt: str
    updatedAt: str


class DipReadingFormEntry(CamelModel):
    tankId: str
    dipLevelCm: float
    waterLevelMm: float
    temperatureC: Optional[float] = None
    densityObserved: Optional[float] = None
    measuredVolumeLitres: float
    notes: Optional[str] = None


class DailyDipBatchFormData(CamelModel):
    stationId: str
    readingDate: str
    readingType: DipReadingType
    recordedBy: Optional[str] = None
    recordedByName: Optional[str] = None
    entries: List[DipReadingFormEntry]


class DipReadingSummaryMetrics(CamelModel):
    todayLoggedCount: int
    totalTanksCount: int
    totalMeasuredVolume: float
    netVarianceLitres: float
    waterAlertCount: int


# --- Lubricants ---
LubricantCategory = Literal[
    "Engine Oils",
    "Gear & Transmission Fluids",
    "Coolants & Brake Fluids",
    "Grease",
    "Emission & Maintenance Fluids",
]
LubricantUnitKind = Literal[
    "packets", "bottles", "cans", "jars", "buckets", "ml", "L", "g", "kg"
]
LubricantNetUnit = Literal["ml", "L", "g", "kg"]
LubricantSaleStatus = Literal["Draft", "Submitted", "Verified", "Returned"]


class LubricantPackOption(CamelModel):
    id: str
    label: str
    unitKind: LubricantUnitKind
    unitLabel: str
    netQuantity: float
    netUnit: LubricantNetUnit
    baseQuantity: float
    baseUnit: Literal["ml", "g"]
    defaultRate: float


class LubricantProduct(CamelModel):
    id: str
    name: str
    category: LubricantCategory
    subCategory: str
    gradeOrVariant: str
    baseType: Optional[
        Literal["Mineral", "Semi-Synthetic", "Full Synthetic", "Concentrate", "Ready-to-Use Premix"]
    ] = None
    vehicleApplication: str
    packOptions: List[LubricantPackOption]
    defaultPackId: str


class LubricantCatalogInput(CamelModel):
    id: Optional[str] = None
    name: str
    category: LubricantCategory
    subCategory: str
    gradeOrVariant: str
    vehicleApplication: str
    packLabel: str
    unitKind: LubricantUnitKind
    unitLabel: str
    netQuantity: float
    netUnit: LubricantNetUnit
    defaultRate: float
    packOptions: Optional[List[LubricantPackOption]] = None


class LubricantSaleEntry(CamelModel):
    id: str
    stationId: str
    shiftId: str
    shiftCode: str
    saleDate: str
    attendantId: str
    attendantName: str
    productId: str
    productName: str
    category: LubricantCategory
    subCategory: str
    gradeOrVariant: str
    packOptionId: str
    packLabel: str
    unitKind: LubricantUnitKind
    unitLabel: str
    openingQty: float
    closingQty: float
    soldQty: float
    basePerUnit: float
    baseUnit: Literal["ml", "g"]
    totalBaseQuantity: float
    unitRate: float
    totalAmount: float
    notes: Optional[str] = None
    status: LubricantSaleStatus
    createdAt: str
    updatedAt: str
    submittedAt: Optional[str] = None
    verifiedAt: Optional[str] = None
    verifiedBy: Optional[str] = None
    managerNotes: Optional[str] = None


class LubricantSaleInput(CamelModel):
    stationId: str
    shiftId: str
    shiftCode: str
    saleDate: str
    attendantId: str
    attendantName: str
    productId: str
    packOptionId: str
    openingQty: float
    closingQty: float
    unitRate: Optional[float] = None
    notes: Optional[str] = None
    status: Optional[LubricantSaleStatus] = None


class LubricantBatchInput(CamelModel):
    inputs: List[LubricantSaleInput]
    submitToManager: bool = False


class LubricantVerifyPayload(CamelModel):
    managerNotes: Optional[str] = None


class LubricantCategoryTotal(CamelModel):
    units: float
    revenue: float


class LubricantSummaryMetrics(CamelModel):
    totalEntries: int
    totalOpeningQty: float
    totalClosingQty: float
    totalSoldQty: float
    totalLiquidMl: float
    totalGreaseGrams: float
    totalPacketsSold: float
    totalRevenue: float
    pendingVerificationCount: int
    verifiedCount: int
    returnedCount: int
    draftCount: int
    categoryTotals: Dict[str, LubricantCategoryTotal]
