import { useState, useEffect, useCallback } from "react";
import { fetchKPISummary, fetchTimeSeries } from "@/lib/api";
import type { KPISummary, TimeSeriesResponse } from "@/types";

export function useKPISummary() {
  const [data, setData] = useState<KPISummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await fetchKPISummary());
      setError(null);
    } catch {
      setError("Failed to fetch KPI summary");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, refetch: load };
}

export function useTimeSeries(metric: string, interval = "1h", hours = 24) {
  const [data, setData] = useState<TimeSeriesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetchTimeSeries(metric, interval, hours)
      .then((d) => { setData(d); setError(null); })
      .catch(() => setError("Failed to fetch time series"))
      .finally(() => setLoading(false));
  }, [metric, interval, hours]);

  return { data, loading, error };
}
