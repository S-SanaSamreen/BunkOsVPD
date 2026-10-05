"use client";

import * as React from "react";
import {
  FuelSupplier,
  SupplierFormData,
  SupplierSummaryMetrics,
  SupplierSortField,
  SupplierSortDirection,
} from "@/types/supplier";
import { BunkOSStatus } from "@/types/common";
import { supplierService } from "../services/supplierService";

export interface UseSuppliersReturn {
  suppliers: FuelSupplier[];
  filteredAndSortedSuppliers: FuelSupplier[];
  summary: SupplierSummaryMetrics | null;
  cities: string[];
  isLoading: boolean;
  isMutating: boolean;
  error: string | null;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  statusFilter: BunkOSStatus | "ALL";
  setStatusFilter: (s: BunkOSStatus | "ALL") => void;
  cityFilter: string | "ALL";
  setCityFilter: (c: string | "ALL") => void;
  sortField: SupplierSortField;
  sortDirection: SupplierSortDirection;
  handleSort: (field: SupplierSortField) => void;
  refetch: () => Promise<void>;
  createSupplier: (data: SupplierFormData) => Promise<FuelSupplier>;
  updateSupplier: (supplierId: string, data: SupplierFormData) => Promise<FuelSupplier>;
  toggleSupplierStatus: (supplierId: string, newStatus: BunkOSStatus) => Promise<FuelSupplier>;
}

export function useSuppliers(dealerId: string = "dealer-01"): UseSuppliersReturn {
  const [suppliers, setSuppliers] = React.useState<FuelSupplier[]>([]);
  const [summary, setSummary] = React.useState<SupplierSummaryMetrics | null>(null);
  const [cities, setCities] = React.useState<string[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isMutating, setIsMutating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Search, Filter & Sort state
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<BunkOSStatus | "ALL">("ALL");
  const [cityFilter, setCityFilter] = React.useState<string | "ALL">("ALL");
  const [sortField, setSortField] = React.useState<SupplierSortField>("name");
  const [sortDirection, setSortDirection] = React.useState<SupplierSortDirection>("asc");

  React.useEffect(() => {
    let isSubscribed = true;

    const loadData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [list, sum, cityList] = await Promise.all([
          supplierService.getSuppliers(dealerId),
          supplierService.getSupplierSummary(dealerId),
          supplierService.getAvailableCities(dealerId),
        ]);
        if (isSubscribed) {
          setSuppliers(list);
          setSummary(sum);
          setCities(cityList);
        }
      } catch (err) {
        if (isSubscribed) {
          const message = err instanceof Error ? err.message : "Failed to load suppliers.";
          setError(message);
        }
      } finally {
        if (isSubscribed) {
          setIsLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isSubscribed = false;
    };
  }, [dealerId]);

  const refetch = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [list, sum, cityList] = await Promise.all([
        supplierService.getSuppliers(dealerId),
        supplierService.getSupplierSummary(dealerId),
        supplierService.getAvailableCities(dealerId),
      ]);
      setSuppliers(list);
      setSummary(sum);
      setCities(cityList);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load suppliers.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [dealerId]);

  const handleSort = React.useCallback((field: SupplierSortField) => {
    setSortField((prevField) => {
      if (prevField === field) {
        setSortDirection((prevDir) => (prevDir === "asc" ? "desc" : "asc"));
        return field;
      }
      setSortDirection("asc");
      return field;
    });
  }, []);

  const filteredAndSortedSuppliers = React.useMemo(() => {
    let result = [...suppliers];

    // Status filter
    if (statusFilter !== "ALL") {
      result = result.filter((s) => s.status === statusFilter);
    }

    // City filter
    if (cityFilter !== "ALL") {
      result = result.filter((s) => s.city.toLowerCase() === cityFilter.toLowerCase());
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          s.contactPerson.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.state.toLowerCase().includes(q) ||
          s.phone.toLowerCase().includes(q) ||
          s.address.toLowerCase().includes(q) ||
          s.email?.toLowerCase().includes(q)
      );
    }

    // Sorting
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "name":
          comparison = a.name.localeCompare(b.name);
          break;
        case "code":
          comparison = a.code.localeCompare(b.code);
          break;
        case "contactPerson":
          comparison = a.contactPerson.localeCompare(b.contactPerson);
          break;
        case "city":
          comparison = a.city.localeCompare(b.city);
          break;
        case "status":
          comparison = a.status.localeCompare(b.status);
          break;
        case "updatedAt":
        default:
          comparison = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
          break;
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });

    return result;
  }, [suppliers, statusFilter, cityFilter, searchQuery, sortField, sortDirection]);

  const createSupplier = React.useCallback(
    async (data: SupplierFormData): Promise<FuelSupplier> => {
      setIsMutating(true);
      setError(null);
      try {
        const created = await supplierService.createSupplier(dealerId, data);
        const [list, sum, cityList] = await Promise.all([
          supplierService.getSuppliers(dealerId),
          supplierService.getSupplierSummary(dealerId),
          supplierService.getAvailableCities(dealerId),
        ]);
        setSuppliers(list);
        setSummary(sum);
        setCities(cityList);
        return created;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to create supplier.";
        setError(message);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [dealerId]
  );

  const updateSupplier = React.useCallback(
    async (supplierId: string, data: SupplierFormData): Promise<FuelSupplier> => {
      setIsMutating(true);
      setError(null);
      try {
        const updated = await supplierService.updateSupplier(dealerId, supplierId, data);
        const [list, sum, cityList] = await Promise.all([
          supplierService.getSuppliers(dealerId),
          supplierService.getSupplierSummary(dealerId),
          supplierService.getAvailableCities(dealerId),
        ]);
        setSuppliers(list);
        setSummary(sum);
        setCities(cityList);
        return updated;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to update supplier.";
        setError(message);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [dealerId]
  );

  const toggleSupplierStatus = React.useCallback(
    async (supplierId: string, newStatus: BunkOSStatus): Promise<FuelSupplier> => {
      setIsMutating(true);
      setError(null);
      try {
        const updated = await supplierService.updateSupplierStatus(dealerId, supplierId, newStatus);
        const [list, sum, cityList] = await Promise.all([
          supplierService.getSuppliers(dealerId),
          supplierService.getSupplierSummary(dealerId),
          supplierService.getAvailableCities(dealerId),
        ]);
        setSuppliers(list);
        setSummary(sum);
        setCities(cityList);
        return updated;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to change supplier status.";
        setError(message);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [dealerId]
  );

  return {
    suppliers,
    filteredAndSortedSuppliers,
    summary,
    cities,
    isLoading,
    isMutating,
    error,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    cityFilter,
    setCityFilter,
    sortField,
    sortDirection,
    handleSort,
    refetch,
    createSupplier,
    updateSupplier,
    toggleSupplierStatus,
  };
}
