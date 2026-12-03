import * as React from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { complianceService } from "../services/complianceService";
import {
  ComplianceDocument,
  ComplianceSummaryMetrics,
  ComplianceFilter,
  ComplianceSortField,
  ComplianceSortDirection,
  ComplianceDocumentFormData,
} from "@/types/compliance";
import { FuelStation } from "@/types/station";
import { stationService } from "@/features/stations/services/stationService";

export function useCompliance() {
  const { user } = useAuth();

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [isMutating, setIsMutating] = React.useState(false);

  const [documents, setDocuments] = React.useState<ComplianceDocument[]>([]);
  const [summary, setSummary] = React.useState<ComplianceSummaryMetrics | null>(null);

  const isDealer = user?.role === "DEALER_OWNER" || user?.role === "SUPER_ADMIN";
  const isManager = user?.role === "STATION_MANAGER";

  const dealerId = "dealer-01";
  const userStationId = user?.stationId || "stn-01";
  const defaultStationId = isDealer ? "ALL" : userStationId;

  const [filter, setFilter] = React.useState<ComplianceFilter>({
    stationId: defaultStationId,
    documentType: "ALL",
    status: "ALL",
    search: "",
  });

  const [sortField, setSortField] = React.useState<ComplianceSortField>("uploadedAt");
  const [sortDirection, setSortDirection] = React.useState<ComplianceSortDirection>("desc");
  const [allStations, setAllStations] = React.useState<FuelStation[]>([]);

  React.useEffect(() => {
    let active = true;
    stationService
      .getStations()
      .then((list) => {
        if (active) setAllStations(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Lookup data
  const stations: FuelStation[] = React.useMemo(
    () =>
      isDealer
        ? allStations
        : allStations.filter((s) => s.id === userStationId),
    [allStations, isDealer, userStationId]
  );

  const fetchData = React.useCallback(async () => {
    if (!dealerId) return;

    if (!isDealer && !isManager) {
      setLoading(false);
      return;
    }

    try {
      const effectiveFilter: ComplianceFilter = {
        ...filter,
        stationId: isDealer ? filter.stationId : userStationId,
      };

      const [docs, sum] = await Promise.all([
        complianceService.getDocuments(dealerId, effectiveFilter, sortField, sortDirection),
        complianceService.getSummaryMetrics(dealerId, effectiveFilter.stationId),
      ]);
      setDocuments(docs);
      setSummary(sum);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load compliance data.");
    } finally {
      setLoading(false);
    }
  }, [dealerId, filter, sortField, sortDirection, isDealer, isManager, userStationId]);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    fetchData();
  }, [fetchData]);

  const handleFilter = React.useCallback((newFilter: Partial<ComplianceFilter>) => {
    setFilter((prev) => ({ ...prev, ...newFilter }));
  }, []);

  const handleSort = React.useCallback((field: ComplianceSortField) => {
    setSortField((prev) => {
      if (prev === field) {
        setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
        return field;
      }
      setSortDirection("asc");
      return field;
    });
  }, []);

  const createDocument = React.useCallback(
    async (data: ComplianceDocumentFormData) => {
      if (!user) return;
      setIsMutating(true);
      try {
        await complianceService.createDocument(dealerId, user.id, data);
        await fetchData();
      } finally {
        setIsMutating(false);
      }
    },
    [dealerId, user, fetchData]
  );

  const updateDocument = React.useCallback(
    async (id: string, data: Partial<ComplianceDocumentFormData>, createNewVersion: boolean = false) => {
      if (!user) return;
      setIsMutating(true);
      try {
        await complianceService.updateDocument(id, user.id, data, createNewVersion);
        await fetchData();
      } finally {
        setIsMutating(false);
      }
    },
    [user, fetchData]
  );

  const archiveDocument = React.useCallback(
    async (id: string) => {
      setIsMutating(true);
      try {
        await complianceService.archiveDocument(id);
        await fetchData();
      } finally {
        setIsMutating(false);
      }
    },
    [fetchData]
  );

  const getDocumentVersions = React.useCallback(async (id: string) => {
    return await complianceService.getDocumentVersions(id);
  }, []);

  return {
    loading,
    error,
    isMutating,
    documents,
    summary,
    stations,
    filter,
    sortField,
    sortDirection,
    isDealer,
    isManager,
    handleFilter,
    handleSort,
    createDocument,
    updateDocument,
    archiveDocument,
    getDocumentVersions,
    fetchData,
  };
}
