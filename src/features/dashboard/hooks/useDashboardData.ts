"use client";

import * as React from "react";

interface UseDashboardDataResult<T> {
  data: T | null;
  isLoading: boolean;
  isRefreshing: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
}

export function useDashboardData<T>(
  fetcher: () => Promise<T>,
  scopeKey?: string,
  refreshMs?: number
): UseDashboardDataResult<T> {
  const [data, setData] = React.useState<T | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);

  const requestId = React.useRef(0);
  const busy = React.useRef(false);
  const load = React.useCallback(async (initial: boolean) => {
    if (!initial && busy.current) return;
    const id = ++requestId.current;
    busy.current = true;
    if (initial) {
      setData(null);
      setIsLoading(true);
      setError(null);
    } else {
      setIsRefreshing(true);
    }
    try {
      const result = await fetcher();
      if (id === requestId.current) {
        setData(result);
        setError(null);
      }
    } catch (err: unknown) {
      if (id === requestId.current) {
        setError(err instanceof Error ? err : new Error("Failed to load dashboard data."));
      }
    } finally {
      if (id === requestId.current) {
        busy.current = false;
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [fetcher]);

  const refresh = React.useCallback(() => load(false), [load]);

  React.useEffect(() => {
    let cancelled = false;
    const invalidate = () => {
      cancelled = true;
      requestId.current += 1;
      busy.current = false;
    };
    queueMicrotask(() => {
      if (!cancelled) void load(true);
    });
    return invalidate;
  }, [scopeKey, load]);

  React.useEffect(() => {
    if (!refreshMs || !scopeKey || scopeKey === "ALL") return;
    const update = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const timer = window.setInterval(update, refreshMs);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [refresh, refreshMs, scopeKey]);

  return {
    data,
    isLoading,
    isRefreshing,
    error,
    refresh,
  };
}
