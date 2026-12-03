from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.permissions.rbac import AuthenticatedContext, get_current_user, require_roles
from app.schemas.common import MessageResponse
from app.schemas.operations import (
    FuelInventory,
    FuelReceipt,
    FuelReceiptDiscrepancyData,
    FuelReceiptFormData,
    FuelReceiptSummaryMetrics,
    FuelReceiptVerificationData,
    InventoryAdjustmentFormData,
    InventoryAdjustmentRequest,
    InventoryMovement,
    InventorySummaryMetrics,
    LubricantBatchInput,
    LubricantCatalogInput,
    LubricantProduct,
    LubricantSaleEntry,
    LubricantSummaryMetrics,
    LubricantVerifyPayload,
)
from app.services.stock_lube_service import StockAndLubricantService

router = APIRouter(tags=["Inventory, Receipts & Lubricants"])


# --- Inventory ---
@router.get("/inventory/summary", response_model=InventorySummaryMetrics)
def get_inventory_summary(
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.get_inventory_summary(db, user, station_id=stationId)


@router.get("/inventory", response_model=List[FuelInventory])
def list_inventory(
    stationId: Optional[str] = None,
    tankId: Optional[str] = None,
    stockStatus: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.list_inventory(
        db, user, station_id=stationId, tank_id=tankId, stock_status=stockStatus
    )


@router.get("/inventory/movements", response_model=List[InventoryMovement])
def list_movements(
    stationId: Optional[str] = None,
    tankId: Optional[str] = None,
    movementType: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.list_movements(
        db, user, station_id=stationId, tank_id=tankId, movement_type=movementType
    )


@router.get("/inventory/adjustments", response_model=List[InventoryAdjustmentRequest])
def list_adjustments(
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.list_adjustments(db, user, station_id=stationId)


@router.post("/inventory/adjustments", response_model=InventoryAdjustmentRequest, status_code=status.HTTP_201_CREATED)
def submit_adjustment(
    payload: InventoryAdjustmentFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.submit_adjustment(db, user, payload)


@router.post("/inventory/adjustments/{adjustment_id}/approve", response_model=InventoryAdjustmentRequest)
def approve_adjustment(
    adjustment_id: str,
    payload: Optional[dict] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.review_adjustment(
        db, user, adjustment_id, True, (payload or {}).get("reviewNotes")
    )


@router.post("/inventory/adjustments/{adjustment_id}/reject", response_model=InventoryAdjustmentRequest)
def reject_adjustment(
    adjustment_id: str,
    payload: Optional[dict] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.review_adjustment(
        db, user, adjustment_id, False, (payload or {}).get("reviewNotes")
    )


# --- Fuel Receipts ---
@router.get("/fuel-receipts/summary", response_model=FuelReceiptSummaryMetrics)
def get_receipt_summary(
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.get_receipt_summary(db, user, station_id=stationId)


@router.get("/fuel-receipts", response_model=List[FuelReceipt])
def list_receipts(
    stationId: Optional[str] = None,
    status_q: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.list_receipts(
        db, user, station_id=stationId, status=status_q, search=search
    )


@router.post("/fuel-receipts", response_model=FuelReceipt, status_code=status.HTTP_201_CREATED)
def create_receipt(
    payload: FuelReceiptFormData,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.create_receipt(db, user, payload)


@router.get("/fuel-receipts/{receipt_id}", response_model=FuelReceipt)
def get_receipt(
    receipt_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.get_receipt(db, user, receipt_id)


@router.patch("/fuel-receipts/{receipt_id}", response_model=FuelReceipt)
def update_receipt(
    receipt_id: str,
    payload: dict,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.update_receipt(db, user, receipt_id, payload)


@router.post("/fuel-receipts/{receipt_id}/submit", response_model=FuelReceipt)
def submit_receipt(
    receipt_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.submit_receipt(db, user, receipt_id)


@router.post("/fuel-receipts/{receipt_id}/discrepancy", response_model=FuelReceipt)
def flag_receipt_discrepancy(
    receipt_id: str,
    payload: FuelReceiptDiscrepancyData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.flag_receipt_discrepancy(db, user, receipt_id, payload)


@router.post("/fuel-receipts/{receipt_id}/verify", response_model=FuelReceipt)
def verify_receipt(
    receipt_id: str,
    payload: FuelReceiptVerificationData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.verify_receipt(db, user, receipt_id, payload)


# --- Lubricants ---
@router.get("/lubricants/catalog", response_model=List[LubricantProduct])
def list_lubricant_catalog(
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.list_lubricant_catalog(db, user)


@router.post("/lubricants/catalog", response_model=LubricantProduct, status_code=status.HTTP_201_CREATED)
def add_lubricant_product(
    payload: LubricantCatalogInput,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.upsert_lubricant_product(db, user, payload)


@router.put("/lubricants/catalog/{product_id}", response_model=LubricantProduct)
def update_lubricant_product(
    product_id: str,
    payload: LubricantCatalogInput,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.upsert_lubricant_product(db, user, payload, product_id=product_id)


@router.delete("/lubricants/catalog/{product_id}", response_model=MessageResponse)
def delete_lubricant_product(
    product_id: str,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    StockAndLubricantService.delete_lubricant_product(db, user, product_id)
    return MessageResponse(success=True, message="Lubricant product removed.")


@router.get("/lubricants/sales/summary", response_model=LubricantSummaryMetrics)
def get_lubricant_summary(
    stationId: Optional[str] = None,
    saleDate: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.get_lubricant_summary(
        db, user, station_id=stationId, sale_date=saleDate
    )


@router.get("/lubricants/sales", response_model=List[LubricantSaleEntry])
def list_lubricant_sales(
    stationId: Optional[str] = None,
    category: Optional[str] = None,
    status_q: Optional[str] = Query(default=None, alias="status"),
    saleDate: Optional[str] = None,
    search: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.list_lubricant_entries(
        db, user, station_id=stationId, category=category, status=status_q, sale_date=saleDate, search=search
    )


@router.put("/lubricants/sales/batch", response_model=List[LubricantSaleEntry])
def save_lubricant_batch(
    payload: LubricantBatchInput,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.save_lubricant_batch(
        db, user, payload.inputs, payload.submitToManager
    )


@router.post("/lubricants/sales/{entry_id}/verify", response_model=LubricantSaleEntry)
def verify_lubricant_entry(
    entry_id: str,
    payload: Optional[LubricantVerifyPayload] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.verify_lubricant_entry(
        db, user, entry_id, True, payload.managerNotes if payload else None
    )


@router.post("/lubricants/sales/{entry_id}/return", response_model=LubricantSaleEntry)
def return_lubricant_entry(
    entry_id: str,
    payload: LubricantVerifyPayload,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.verify_lubricant_entry(
        db, user, entry_id, False, payload.managerNotes
    )


@router.post("/lubricants/sales/verify-all")
def verify_all_lubricants(
    stationId: str,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    count = StockAndLubricantService.verify_all_lubricants(db, user, stationId)
    return {"verifiedCount": count}


@router.delete("/lubricants/sales/{entry_id}", response_model=MessageResponse)
def delete_lubricant_entry(
    entry_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    StockAndLubricantService.delete_lubricant_entry(db, user, entry_id)
    return MessageResponse(success=True, message="Lubricant entry deleted.")
