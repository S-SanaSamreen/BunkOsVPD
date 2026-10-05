"use client";

import * as React from "react";
import { Shift } from "@/types/shift";
import { useShifts } from "@/features/shifts/hooks/useShifts";
import { useMeterReadings } from "@/features/meter-readings/hooks/useMeterReadings";
import { useFuelDispensing } from "@/features/fuel-dispensing/hooks/useFuelDispensing";
import { useSales } from "@/features/sales/hooks/useSales";
import { MockAttendantVerificationService } from "../services/attendantVerificationService";
import { AttendantVerificationItem } from "@/types/attendant-verification";
import { ROUTES } from "@/lib/constants/routes";
import { useAuth } from "@/lib/auth/AuthContext";

export type VerificationStage =
  | "SUBMITTED"
  | "UNDER_VERIFICATION"
  | "RETURNED"
  | "VERIFIED"
  | "CLOSED"
  | "NO_ACTIVE_SUBMISSION";

export interface SubmissionSummaryItem {
  id: string;
  title: string;
  description: string;
  statusText: string;
  statusVariant: "complete" | "pending" | "warning";
  count: number;
  href: string;
}

export function usePumpAttendantVerificationStatus() {
  const { user } = useAuth();
  const {
    filteredAndSortedShifts,
    isLoading: shiftsLoading,
    error: shiftsError,
    getStationName,
    getUserName,
    refetch: refetchShifts,
  } = useShifts();

  const { readings, isLoading: readingsLoading } = useMeterReadings();
  const { filteredAndSortedRecords: dispensingRecords, isLoading: dispensingLoading } = useFuelDispensing();
  const { allReconciliations, isLoading: salesLoading } = useSales();

  const [queueItems, setQueueItems] = React.useState<AttendantVerificationItem[]>([]);
  const [selectedShiftId, setSelectedShiftId] = React.useState<string | null>(null);

  const isLoading = shiftsLoading || readingsLoading || dispensingLoading || salesLoading;
  const error = shiftsError;

  // Filter shifts relevant for verification display
  const verificationShifts = React.useMemo(() => {
    return filteredAndSortedShifts.filter((s) => {
      const isReturned =
        Boolean(s.notes?.includes("Revision requested:") || (s.status === "Open" && s.notes?.includes("Revision")));
      return (
        s.status === "Submitted" ||
        s.status === "Under Verification" ||
        s.status === "Verified" ||
        s.status === "Closed" ||
        isReturned
      );
    });
  }, [filteredAndSortedShifts]);

  // Determine priority active shift:
  // 1. Current submitted / under-verification shift
  // 2. Returned-for-correction shift
  // 3. Verified shift
  // 4. Closed shift
  const defaultPriorityShift = React.useMemo<Shift | null>(() => {
    // 1. Submitted or Under Verification
    const submittedOrUnderReview = filteredAndSortedShifts.find(
      (s) => s.status === "Submitted" || s.status === "Under Verification"
    );
    if (submittedOrUnderReview) return submittedOrUnderReview;

    // 2. Returned for correction
    const returned = filteredAndSortedShifts.find(
      (s) =>
        s.status === "Open" &&
        (s.notes?.includes("Revision requested:") || s.notes?.includes("Revision"))
    );
    if (returned) return returned;

    // 3. Verified
    const verified = filteredAndSortedShifts.find((s) => s.status === "Verified");
    if (verified) return verified;

    // 4. Closed
    const closed = filteredAndSortedShifts.find((s) => s.status === "Closed");
    if (closed) return closed;

    return null;
  }, [filteredAndSortedShifts]);

  // The active shift either matches selectedShiftId or falls back to defaultPriorityShift
  const activeShift = React.useMemo<Shift | null>(() => {
    if (selectedShiftId) {
      const found = filteredAndSortedShifts.find((s) => s.id === selectedShiftId);
      if (found) return found;
    }
    return defaultPriorityShift;
  }, [selectedShiftId, filteredAndSortedShifts, defaultPriorityShift]);

  // Load verification queue items asynchronously for extra context
  React.useEffect(() => {
    let isMounted = true;
    const stationId = activeShift?.stationId;
    if (!stationId) return;

    MockAttendantVerificationService.getVerificationQueue(stationId)
      .then((items) => {
        if (isMounted) {
          setQueueItems(items);
        }
      })
      .catch(() => {
        // Non-blocking fallback
      });

    return () => {
      isMounted = false;
    };
  }, [activeShift?.stationId]);

  // Find any queue item matching this shift or attendant
  const relatedQueueItem = React.useMemo(() => {
    if (!activeShift) return null;
    return (
      queueItems.find((i) => i.shiftId === activeShift.id) ||
      queueItems.find((i) => i.attendantId === user?.id && i.status === "RETURNED") ||
      null
    );
  }, [activeShift, queueItems, user?.id]);

  // Determine verification stage
  const isReturned = React.useMemo(() => {
    if (!activeShift) return false;
    const hasRevisionNote =
      Boolean(activeShift.notes?.includes("Revision requested:") ||
      (activeShift.status === "Open" && activeShift.notes?.includes("Revision")));
    const isQueueReturned = relatedQueueItem?.status === "RETURNED";
    return hasRevisionNote || isQueueReturned;
  }, [activeShift, relatedQueueItem]);

  const verificationStage = React.useMemo<VerificationStage>(() => {
    if (!activeShift) return "NO_ACTIVE_SUBMISSION";
    if (isReturned) return "RETURNED";
    if (activeShift.status === "Submitted") return "SUBMITTED";
    if (activeShift.status === "Under Verification") return "UNDER_VERIFICATION";
    if (activeShift.status === "Verified") return "VERIFIED";
    if (activeShift.status === "Closed") return "CLOSED";
    return "NO_ACTIVE_SUBMISSION";
  }, [activeShift, isReturned]);

  // Extract return reason and manager info
  const returnReason = React.useMemo<string | null>(() => {
    if (!isReturned) return null;
    if (relatedQueueItem?.notes) return relatedQueueItem.notes;
    if (activeShift?.notes) {
      const match = activeShift.notes
        .split("|")
        .map((s) => s.trim())
        .find((s) => s.startsWith("Revision requested:") || s.toLowerCase().includes("revision"));
      if (match) {
        return match.replace(/^Revision requested:\s*/i, "").trim();
      }
      return activeShift.notes;
    }
    return "The Station Manager returned this shift for correction. Please review your entries and resubmit.";
  }, [isReturned, relatedQueueItem, activeShift]);

  const managerName = React.useMemo(() => {
    if (!activeShift) return "Station Manager";
    return getUserName(activeShift.managerId) || "Station Manager";
  }, [activeShift, getUserName]);

  // Submission Summary records for the active shift
  const submissionSummary = React.useMemo<SubmissionSummaryItem[]>(() => {
    if (!activeShift) return [];

    const items: SubmissionSummaryItem[] = [];

    // 1. Opening Meter Readings
    const shiftOpening = readings.filter(
      (r) => r.shiftId === activeShift.id && r.readingType === "OPENING"
    );
    const openingSubmitted = shiftOpening.filter(
      (r) => r.status === "Submitted" || r.status === "Under Verification" || r.status === "Verified"
    ).length;
    const openingDraft = shiftOpening.filter((r) => r.status === "Draft").length;

    items.push({
      id: "opening-readings",
      title: "Opening Meter Readings",
      description:
        shiftOpening.length === 0
          ? "No readings recorded"
          : openingDraft > 0
          ? `${openingSubmitted} / ${shiftOpening.length} submitted (${openingDraft} draft)`
          : `${shiftOpening.length} opening reading(s) submitted`,
      statusText:
        shiftOpening.length === 0
          ? "Not Recorded"
          : openingDraft > 0
          ? "Drafts Pending"
          : "Submitted",
      statusVariant:
        shiftOpening.length === 0
          ? "pending"
          : openingDraft > 0
          ? "warning"
          : "complete",
      count: shiftOpening.length,
      href: ROUTES.ATTENDANT.METER_READINGS,
    });

    // 2. Fuel Dispensing
    const shiftDispensing = dispensingRecords.filter((r) => r.shiftId === activeShift.id);
    const dispSubmitted = shiftDispensing.filter(
      (r) => r.status === "Submitted" || r.status === "Under Review" || r.status === "Reviewed"
    ).length;
    const dispDraft = shiftDispensing.filter((r) => r.status === "Draft").length;

    items.push({
      id: "fuel-dispensing",
      title: "Fuel Dispensing",
      description:
        shiftDispensing.length === 0
          ? "No dispensing logs recorded"
          : dispDraft > 0
          ? `${dispSubmitted} / ${shiftDispensing.length} submitted (${dispDraft} draft)`
          : `${shiftDispensing.length} dispensing record(s) logged`,
      statusText:
        shiftDispensing.length === 0
          ? "Not Recorded"
          : dispDraft > 0
          ? "Drafts Pending"
          : "Submitted",
      statusVariant:
        shiftDispensing.length === 0
          ? "pending"
          : dispDraft > 0
          ? "warning"
          : "complete",
      count: shiftDispensing.length,
      href: ROUTES.ATTENDANT.FUEL_DISPENSING,
    });

    // 3. Sales & Payment Collection
    const shiftSales = allReconciliations.find((r) => r.shiftId === activeShift.id);

    items.push({
      id: "sales-collection",
      title: "Sales & Payment Collection",
      description: !shiftSales
        ? "No sales reconciliation recorded"
        : shiftSales.status === "Draft"
        ? "Reconciliation draft pending submission"
        : shiftSales.status === "Returned"
        ? "Sales returned for correction"
        : `Collection status: ${shiftSales.status}`,
      statusText: !shiftSales
        ? "Pending"
        : shiftSales.status === "Draft"
        ? "Draft"
        : shiftSales.status === "Returned"
        ? "Returned"
        : "Reconciled",
      statusVariant: !shiftSales
        ? "pending"
        : shiftSales.status === "Draft" || shiftSales.status === "Returned"
        ? "warning"
        : "complete",
      count: shiftSales ? 1 : 0,
      href: ROUTES.ATTENDANT.SALES,
    });

    // 4. Closing Meter Readings
    const shiftClosing = readings.filter(
      (r) => r.shiftId === activeShift.id && r.readingType === "CLOSING"
    );
    const closingSubmitted = shiftClosing.filter(
      (r) => r.status === "Submitted" || r.status === "Under Verification" || r.status === "Verified"
    ).length;
    const closingDraft = shiftClosing.filter((r) => r.status === "Draft").length;

    items.push({
      id: "closing-readings",
      title: "Closing Meter Readings",
      description:
        shiftClosing.length === 0
          ? "No closing readings recorded"
          : closingDraft > 0
          ? `${closingSubmitted} / ${shiftClosing.length} submitted (${closingDraft} draft)`
          : `${shiftClosing.length} closing reading(s) submitted`,
      statusText:
        shiftClosing.length === 0
          ? "Not Recorded"
          : closingDraft > 0
          ? "Drafts Pending"
          : "Submitted",
      statusVariant:
        shiftClosing.length === 0
          ? "pending"
          : closingDraft > 0
          ? "warning"
          : "complete",
      count: shiftClosing.length,
      href: ROUTES.ATTENDANT.METER_READINGS + "/closing",
    });

    return items;
  }, [activeShift, readings, dispensingRecords, allReconciliations]);

  const refetch = React.useCallback(async () => {
    await refetchShifts();
    if (activeShift?.stationId) {
      try {
        const items = await MockAttendantVerificationService.getVerificationQueue(activeShift.stationId);
        setQueueItems(items);
      } catch {
        // Non-blocking
      }
    }
  }, [refetchShifts, activeShift]);

  return {
    activeShift,
    verificationShifts,
    selectedShiftId,
    setSelectedShiftId,
    verificationStage,
    isReturned,
    returnReason,
    managerName,
    submissionSummary,
    getStationName,
    isLoading,
    error,
    refetch,
  };
}
