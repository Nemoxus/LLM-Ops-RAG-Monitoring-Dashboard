import axios from "axios";
import type {
  KPISummary,
  TimeSeriesResponse,
  CostBreakdownResponse,
  PaginatedTraces,
  Trace,
  AlertListResponse,
  QualitySummary,
  EmbeddingPoint,
  QualityScatterPoint,
  LatencyPercentilesResponse,
  ErrorBreakdownResponse,
  CostByModelResponse,
} from "@/types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const client = axios.create({
  baseURL: API_BASE,
  timeout: 30_000,
  headers: { "Content-Type": "application/json" },
});

// ─── KPI & Metrics ────────────────────────────────────────────────────────────

// ─── MOCK DATA ───────────────────────────────────────────────────────────────
const MOCK_MODE = false;

export async function fetchKPISummary(): Promise<KPISummary> {
  if (MOCK_MODE) {
    return {
      total_requests_24h: 12450,
      avg_latency_p50: 245,
      avg_latency_p95: 890,
      total_cost_24h: 42.50,
      error_rate_24h: 0.015,
      avg_faithfulness: 0.92,
      avg_relevance: 0.88,
    };
  }
  const res = await client.get<KPISummary>("/api/metrics/kpi-summary");
  return res.data;
}

export async function fetchTimeSeries(
  metric: string,
  interval: string = "1h",
  hours: number = 24
): Promise<TimeSeriesResponse> {
  if (MOCK_MODE) {
    const data = [];
    const now = Date.now();
    const intervalMs = interval === "1d" ? 24 * 3600 * 1000 : 3600 * 1000;
    for (let i = hours; i >= 0; i--) {
      const timestamp = new Date(now - i * intervalMs).toISOString();
      let value = 0;
      if (metric === "requests") {
        value = Math.floor(Math.random() * 500) + (interval === "1d" ? 5000 : 100);
      } else {
        value = Math.random() * 100;
      }
      data.push({ timestamp, value });
    }
    return { metric, interval, data };
  }
  const res = await client.get<TimeSeriesResponse>("/api/metrics/timeseries", {
    params: { metric, interval, hours },
  });
  return res.data;
}

export async function fetchCostBreakdown(hours: number = 24): Promise<CostBreakdownResponse> {
  const res = await client.get<CostBreakdownResponse>("/api/metrics/cost-breakdown", {
    params: { hours },
  });
  return res.data;
}

export async function fetchLatencyPercentiles(
  interval: string = "1h",
  hours: number = 24
): Promise<LatencyPercentilesResponse> {
  const res = await client.get<LatencyPercentilesResponse>("/api/metrics/latency-percentiles", {
    params: { interval, hours },
  });
  return res.data;
}

export async function fetchErrorBreakdown(days: number = 30): Promise<ErrorBreakdownResponse> {
  const res = await client.get<ErrorBreakdownResponse>("/api/metrics/error-breakdown", {
    params: { days },
  });
  return res.data;
}

export async function fetchCostByModel(days: number = 30): Promise<CostByModelResponse> {
  const res = await client.get<CostByModelResponse>("/api/metrics/cost-by-model", {
    params: { days },
  });
  return res.data;
}

// ─── Traces ───────────────────────────────────────────────────────────────────

export async function fetchTraces(params: {
  page?: number;
  page_size?: number;
  model?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
}): Promise<PaginatedTraces> {
  const res = await client.get<PaginatedTraces>("/api/traces", { params });
  return res.data;
}

export async function fetchTrace(traceId: string): Promise<Trace> {
  const res = await client.get<Trace>(`/api/traces/${traceId}`);
  return res.data;
}

// ─── Alerts ───────────────────────────────────────────────────────────────────

export async function fetchAlerts(params?: {
  severity?: string;
  resolved?: boolean;
  limit?: number;
}): Promise<AlertListResponse> {
  const res = await client.get<AlertListResponse>("/api/alerts", { params });
  return res.data;
}

export async function resolveAlert(alertId: string): Promise<void> {
  await client.patch(`/api/alerts/${alertId}/resolve`);
}

// ─── Quality ──────────────────────────────────────────────────────────────────

export async function fetchQualitySummary(): Promise<QualitySummary> {
  const res = await client.get<QualitySummary>("/api/quality/summary");
  return res.data;
}

export async function fetchQualityScatter(): Promise<QualityScatterPoint[]> {
  const res = await client.get<QualityScatterPoint[]>("/api/quality/scatter");
  return res.data;
}

// ─── Embeddings ───────────────────────────────────────────────────────────────

export async function fetchEmbeddingProjection(
  dims: 2 | 3 = 2
): Promise<EmbeddingPoint[]> {
  const res = await client.get<EmbeddingPoint[]>("/api/embeddings/projection", {
    params: { dims },
  });
  return res.data;
}

export interface DemoQueryResponse {
  response: string;
  trace_id: string;
  latency_ms: number;
  tokens_used: number;
  faithfulness_score: number;
  relevance_score: number;
  hallucination_flag: boolean;
}

export async function runDemoQuery(
  query: string,
  model: string = "gemini-2.0-flash",
  userId: string = "demo_user"
): Promise<DemoQueryResponse> {
  const res = await client.post("/api/demo/query", {
    query,
    model,
    user_id: userId,
  });
  return res.data;
}

// ─── Health ───────────────────────────────────────────────────────────────────

export async function checkHealth(): Promise<{ status: string; version: string }> {
  const res = await client.get("/health");
  return res.data;
}
