"use client";

import * as React from "react";
import { ManagedUser } from "@/types/user";
import { Shift } from "@/types/shift";
import { userService } from "../services/userService";
import { shiftService } from "@/features/shifts/services/shiftService";
import { MockAttendantVerificationService } from "@/features/attendant-verification/services/attendantVerificationService";
import { AttendantVerificationItem } from "@/types/attendant-verification";

export interface AttendantWithShiftStatus {
  user: ManagedUser;
  currentShift: Shift | null;
  latestShift: Shift | null;
  recentShifts: Shift[];
  hasPendingVerification: boolean;
  pendingVerificationCount: number;
}

export interface StationAttendantSummaryMetrics {
  totalAttendants: number;
  activeAttendants: number;
  currentlyOnShift: number;
  pendingVerification: number;
}

export function useStationAttendants(stationId: string) {
  const [attendants, setAttendants] = React.useState<AttendantWithShiftStatus[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"Active" | "Inactive" | "ALL">("ALL");
  const [shiftFilter, setShiftFilter] = React.useState<"ALL" | "ON_SHIFT" | "OFF_SHIFT">("ALL");

  // Load attendants asynchronously
  React.useEffect(() => {
    let isMounted = true;
    if (!stationId) return;

    Promise.all([
      userService.getUsers("dealer-01"),
      shiftService.getShifts({ stationId }),
      MockAttendantVerificationService.getVerificationQueue(stationId).catch(() => [] as AttendantVerificationItem[]),
    ])
      .then(([allUsers, stationShifts, verificationItems]) => {
        if (!isMounted) return;

        // Filter attendants assigned to this station
        const stationOperators = allUsers.filter(
          (u) =>
            u.role === "PUMP_OPERATOR" &&
            (u.stationIds.includes(stationId) || (stationId === "stn-01" && u.id.includes("op-01")))
        );

        // Match each attendant with their shift state & verification items
        const enriched: AttendantWithShiftStatus[] = stationOperators.map((operator) => {
          const operatorShifts = stationShifts.filter(
            (s) =>
              s.attendantIds.includes(operator.id) ||
              (operator.id.includes("attendant") && s.attendantIds.some((id) => id.includes("op-01")))
          );

          operatorShifts.sort((a, b) => {
            const dateDiff = new Date(b.shiftDate).getTime() - new Date(a.shiftDate).getTime();
            if (dateDiff !== 0) return dateDiff;
            return b.startTime.localeCompare(a.startTime);
          });

          const currentShift = operatorShifts.find((s) => s.status === "Open") || null;
          const latestShift = operatorShifts[0] || null;
          const recentShifts = operatorShifts.slice(0, 5);

          const opVerItems = verificationItems.filter(
            (v) => v.attendantId === operator.id && v.status === "PENDING_VERIFICATION"
          );
          const shiftPending = operatorShifts.some(
            (s) => s.status === "Submitted" || s.status === "Under Verification"
          );

          return {
            user: operator,
            currentShift,
            latestShift,
            recentShifts,
            hasPendingVerification: shiftPending || opVerItems.length > 0,
            pendingVerificationCount: opVerItems.length + (shiftPending ? 1 : 0),
          };
        });

        setAttendants(enriched);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (!isMounted) return;
        const msg = err instanceof Error ? err.message : "Failed to load station attendants.";
        setError(msg);
        setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [stationId]);

  const refetch = React.useCallback(async () => {
    if (!stationId) return;
    setIsLoading(true);
    setError(null);
    try {
      const [allUsers, stationShifts, verificationItems] = await Promise.all([
        userService.getUsers("dealer-01"),
        shiftService.getShifts({ stationId }),
        MockAttendantVerificationService.getVerificationQueue(stationId).catch(() => [] as AttendantVerificationItem[]),
      ]);

      const stationOperators = allUsers.filter(
        (u) =>
          u.role === "PUMP_OPERATOR" &&
          (u.stationIds.includes(stationId) || (stationId === "stn-01" && u.id.includes("op-01")))
      );

      const enriched: AttendantWithShiftStatus[] = stationOperators.map((operator) => {
        const operatorShifts = stationShifts.filter(
          (s) =>
            s.attendantIds.includes(operator.id) ||
            (operator.id.includes("attendant") && s.attendantIds.some((id) => id.includes("op-01")))
        );

        operatorShifts.sort((a, b) => {
          const dateDiff = new Date(b.shiftDate).getTime() - new Date(a.shiftDate).getTime();
          if (dateDiff !== 0) return dateDiff;
          return b.startTime.localeCompare(a.startTime);
        });

        const currentShift = operatorShifts.find((s) => s.status === "Open") || null;
        const latestShift = operatorShifts[0] || null;
        const recentShifts = operatorShifts.slice(0, 5);

        const opVerItems = verificationItems.filter(
          (v) => v.attendantId === operator.id && v.status === "PENDING_VERIFICATION"
        );
        const shiftPending = operatorShifts.some(
          (s) => s.status === "Submitted" || s.status === "Under Verification"
        );

        return {
          user: operator,
          currentShift,
          latestShift,
          recentShifts,
          hasPendingVerification: shiftPending || opVerItems.length > 0,
          pendingVerificationCount: opVerItems.length + (shiftPending ? 1 : 0),
        };
      });

      setAttendants(enriched);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load station attendants.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [stationId]);

  // Filtered list
  const filteredAttendants = React.useMemo(() => {
    return attendants.filter((item) => {
      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = item.user.name.toLowerCase().includes(q);
        const matchesPhone = item.user.phone.toLowerCase().includes(q);
        const matchesEmail = item.user.email.toLowerCase().includes(q);
        if (!matchesName && !matchesPhone && !matchesEmail) return false;
      }

      // Status filter
      if (statusFilter !== "ALL" && item.user.status !== statusFilter) {
        return false;
      }

      // Shift status filter
      if (shiftFilter === "ON_SHIFT" && !item.currentShift) {
        return false;
      }
      if (shiftFilter === "OFF_SHIFT" && item.currentShift) {
        return false;
      }

      return true;
    });
  }, [attendants, searchQuery, statusFilter, shiftFilter]);

  // Summary metrics
  const summary = React.useMemo<StationAttendantSummaryMetrics>(() => {
    return {
      totalAttendants: attendants.length,
      activeAttendants: attendants.filter((a) => a.user.status === "Active").length,
      currentlyOnShift: attendants.filter((a) => a.currentShift !== null).length,
      pendingVerification: attendants.filter((a) => a.hasPendingVerification).length,
    };
  }, [attendants]);

  // Station-scoped attendant creation (Manager cannot create dealer/managers, role locked to PUMP_OPERATOR)
  const createAttendant = React.useCallback(
    async (data: { name: string; email: string; phone: string }) => {
      if (!stationId) throw new Error("Station context is required to create an attendant.");
      const newAttendant = await userService.createUser("dealer-01", {
        name: data.name.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        role: "PUMP_OPERATOR",
        stationIds: [stationId],
        status: "Active",
      });
      await refetch();
      return newAttendant;
    },
    [stationId, refetch]
  );

  // Edit attendant details (name, email, phone)
  const updateAttendant = React.useCallback(
    async (userId: string, data: { name: string; email: string; phone: string; status?: "Active" | "Inactive" }) => {
      if (!stationId) throw new Error("Station context is required.");
      const updated = await userService.updateUser("dealer-01", userId, {
        name: data.name.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        role: "PUMP_OPERATOR",
        stationIds: [stationId],
        status: data.status || "Active",
      });
      await refetch();
      return updated;
    },
    [stationId, refetch]
  );

  // Toggle attendant active/inactive status
  const toggleAttendantStatus = React.useCallback(
    async (userId: string, currentStatus: "Active" | "Inactive") => {
      const nextStatus = currentStatus === "Active" ? "Inactive" : "Active";
      const updated = await userService.updateUserStatus("dealer-01", userId, nextStatus);
      await refetch();
      return updated;
    },
    [refetch]
  );

  return {
    attendants,
    filteredAttendants,
    summary,
    isLoading,
    error,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    shiftFilter,
    setShiftFilter,
    createAttendant,
    updateAttendant,
    toggleAttendantStatus,
    refetch,
  };
}
