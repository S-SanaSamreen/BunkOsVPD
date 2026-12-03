"use client";

import * as React from "react";
import {
  LubricantCatalogInput,
  LubricantFilter,
  LubricantProduct,
  LubricantSaleEntry,
  LubricantSaleInput,
  LubricantSummaryMetrics,
} from "@/types/lubricants";
import {
  lubricantService,
  LUBRICANTS_UPDATED_EVENT,
} from "../services/lubricantService";

export function useLubricants(initialFilter?: LubricantFilter) {
  const [filter, setFilter] = React.useState<LubricantFilter>(
    initialFilter || {}
  );
  const [catalog, setCatalog] = React.useState<LubricantProduct[]>(() =>
    lubricantService.getCatalog()
  );
  const [entries, setEntries] = React.useState<LubricantSaleEntry[]>([]);
  const [summary, setSummary] = React.useState<LubricantSummaryMetrics | null>(
    null
  );
  const [isLoading, setIsLoading] = React.useState(true);
  const [isMutating, setIsMutating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const suggestions: LubricantProduct[] = React.useMemo(
    () => lubricantService.getSuggestions(),
    []
  );

  const fetchLubricants = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [list, metrics, catalogItems] = await Promise.all([
        lubricantService.getEntries(filter),
        lubricantService.getSummary(filter),
        lubricantService.fetchCatalog(),
      ]);
      setCatalog(catalogItems);
      setEntries(list);
      setSummary(metrics);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to load lubricant records."
      );
    } finally {
      setIsLoading(false);
    }
  }, [filter]);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      lubricantService.getEntries(filter),
      lubricantService.getSummary(filter),
      lubricantService.fetchCatalog(),
    ])
      .then(([list, metrics, catalogItems]) => {
        if (!active) return;
        setCatalog(catalogItems);
        setEntries(list);
        setSummary(metrics);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load lubricant records."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filter]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const handleSync = () => {
      fetchLubricants();
    };

    window.addEventListener(LUBRICANTS_UPDATED_EVENT, handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener(LUBRICANTS_UPDATED_EVENT, handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, [fetchLubricants]);

  const addCatalogProduct = React.useCallback(
    async (input: LubricantCatalogInput) => {
      setIsMutating(true);
      setError(null);
      try {
        const added = await lubricantService.addCatalogProduct(input);
        await fetchLubricants();
        return added;
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to add lubricant.";
        setError(msg);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [fetchLubricants]
  );

  const updateCatalogProduct = React.useCallback(
    async (id: string, input: LubricantCatalogInput) => {
      setIsMutating(true);
      setError(null);
      try {
        const updated = await lubricantService.updateCatalogProduct(id, input);
        await fetchLubricants();
        return updated;
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to update lubricant.";
        setError(msg);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [fetchLubricants]
  );

  const deleteCatalogProduct = React.useCallback(
    async (id: string) => {
      setIsMutating(true);
      setError(null);
      try {
        await lubricantService.deleteCatalogProduct(id);
        await fetchLubricants();
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to delete lubricant.";
        setError(msg);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [fetchLubricants]
  );

  const saveOrUpdateBatch = React.useCallback(
    async (inputs: LubricantSaleInput[], submitToManager: boolean) => {
      setIsMutating(true);
      setError(null);
      try {
        const saved = await lubricantService.saveOrUpdateBatch(
          inputs,
          submitToManager
        );
        await fetchLubricants();
        return saved;
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to save lubricant sales.";
        setError(msg);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [fetchLubricants]
  );

  const deleteEntry = React.useCallback(
    async (id: string) => {
      setIsMutating(true);
      try {
        await lubricantService.deleteEntry(id);
        await fetchLubricants();
      } finally {
        setIsMutating(false);
      }
    },
    [fetchLubricants]
  );

  const verifyEntry = React.useCallback(
    async (id: string, verifiedBy: string, notes?: string) => {
      setIsMutating(true);
      try {
        await lubricantService.verifyEntry(id, verifiedBy, notes);
        await fetchLubricants();
      } finally {
        setIsMutating(false);
      }
    },
    [fetchLubricants]
  );

  const returnEntry = React.useCallback(
    async (id: string, reason: string) => {
      setIsMutating(true);
      try {
        await lubricantService.returnEntry(id, reason);
        await fetchLubricants();
      } finally {
        setIsMutating(false);
      }
    },
    [fetchLubricants]
  );

  const verifyAllSubmitted = React.useCallback(
    async (stationId: string, verifiedBy: string) => {
      setIsMutating(true);
      try {
        const count = await lubricantService.verifyAllSubmitted(
          stationId,
          verifiedBy
        );
        await fetchLubricants();
        return count;
      } finally {
        setIsMutating(false);
      }
    },
    [fetchLubricants]
  );

  return {
    catalog,
    suggestions,
    entries,
    summary,
    filter,
    setFilter,
    isLoading,
    isMutating,
    error,
    refetch: fetchLubricants,
    addCatalogProduct,
    updateCatalogProduct,
    deleteCatalogProduct,
    saveOrUpdateBatch,
    deleteEntry,
    verifyEntry,
    returnEntry,
    verifyAllSubmitted,
  };
}
