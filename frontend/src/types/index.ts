// Shared TypeScript types for the LLM RAG Monitoring Dashboard

// ─── Enums ────────────────────────────────────────────────────────────────────
export type TraceStatus = "success" | "error" | "timeout";
export type SpanType = "embedding" | "retrieval" | "rerank" | "llm_call" | "postprocess";
export type AlertType = "latency_spike" | "cost_spike" | "quality_drop" | "error_rate_spike";
export type AlertSeverity = "info" | "warning" | "critical";

// ─── Core entities ────────────────────────────────────────────────────────────
export interface Span {
  span_id: string;
  trace_id: string;
  span_type: SpanType;
  start_offset_ms: number;
  duration_ms: number;
  metadata: Record<string, unknown>;
}

export interface Retrieval {
  retrieval_id: string;
  trace_id: string;
  query_embedding: number[] | null;
  retrieved_doc_ids: string[];
  similarity_scores: number[];
  rerank_scores: number[] | null;
  top_k: number;
}

export interface Evaluation {
  eval_id: string;
  trace_id: string;
  faithfulness_score: number | null;
  relevance_score: number | null;
  hallucination_flag: boolean;
  evaluator_model: string;
}

export interface Trace {
  trace_id: string;
  timestamp: string;
  user_id: string;
  endpoint: string;
  model: string;
  status: TraceStatus;
  total_latency_ms: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_cost_usd: number;
  error_type: string | null;
  spans?: Span[];
  retrievals?: Retrieval[];
  evaluations?: Evaluation[];
}

export interface TraceListItem {
  trace_id: string;
  timestamp: string;
  user_id: string;
  endpoint: string;
  model: string;
  status: TraceStatus;
  total_latency_ms: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_cost_usd: number;
  error_type: string | null;
}

export interface Alert {
  alert_id: string;
  alert_type: AlertType;
  severity: AlertSeverity;
  triggered_at: string;
  resolved_at: string | null;
  related_trace_ids: string[] | null;
  description: string;
}

// ─── Metrics ──────────────────────────────────────────────────────────────────
export interface TimeSeriesPoint {
  timestamp: string;
  value: number;
  label?: string;
}

export interface TimeSeriesResponse {
  metric: string;
  interval: string;
  data: TimeSeriesPoint[];
}

export interface CostBreakdownItem {
  model: string;
  endpoint: string;
  total_cost: number;
  request_count: number;
}

export interface CostBreakdownResponse {
  items: CostBreakdownItem[];
  total: number;
}

export interface LatencyPercentilePoint {
  timestamp: string;
  p50: number;
  p95: number;
  p99: number;
}

export interface LatencyPercentilesResponse {
  interval: string;
  data: LatencyPercentilePoint[];
}

export interface ErrorBreakdownPoint {
  date: string;
  success: number;
  error: number;
  timeout: number;
  total: number;
}

export interface ErrorBreakdownResponse {
  data: ErrorBreakdownPoint[];
}

export interface CostByModelPoint {
  date: string;
  costs: Record<string, number>;
}

export interface CostByModelResponse {
  models: string[];
  data: CostByModelPoint[];
}

export interface KPISummary {
  total_requests_24h: number;
  avg_latency_p50: number;
  avg_latency_p95: number;
  avg_latency_p99: number;
  total_cost_24h: number;
  error_rate_24h: number;
  avg_faithfulness: number;
}

export interface QualitySummary {
  avg_faithfulness: number;
  avg_relevance: number;
  hallucination_rate: number;
  total_evaluations: number;
}

export interface EmbeddingPoint {
  id: string;
  x: number;
  y: number;
  z?: number;
  doc_type: string;
  content_preview: string;
  source?: string;
  similarity_score?: number;
}

export interface QualityScatterPoint {
  trace_id: string;
  similarity_score: number;
  faithfulness_score: number;
  status: TraceStatus;
}

// ─── API Response wrappers ────────────────────────────────────────────────────
export interface PaginatedTraces {
  traces: TraceListItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface AlertListResponse {
  alerts: Alert[];
  total: number;
}

// ─── Live feed ────────────────────────────────────────────────────────────────
export interface LiveFeedItem {
  trace_id: string;
  timestamp: string;
  model: string;
  endpoint: string;
  status: TraceStatus;
  total_latency_ms: number;
  total_cost_usd: number;
}
