// TypeScript types for the Settings & Configuration UI (Phase 7.5)

export interface ApiKeyStatus {
  provider: "gemini" | "openrouter";
  masked_hint: string | null;  // e.g. "••••abc4" or null if not set
  status: "connected" | "error" | "not_set";
  last_tested_at: string | null;
}

export interface ModelConfig {
  id: string;
  name: string;
  model_string: string;
  provider: "gemini" | "openrouter";
  enabled: boolean;
  order: number;
}

export interface RagPipelineConfig {
  top_k: number;
  similarity_threshold: number;
  reranking_enabled: boolean;
  evaluator_model: string;
  max_tokens: number;
}

export interface AnomalyThreshold {
  metric: string;
  z_score_threshold: number;
  severity: "info" | "warning" | "critical";
}

export interface AnomalyConfig {
  thresholds: AnomalyThreshold[];
  job_interval_minutes: number;
  rolling_window_hours: number;
}

export interface AppPreferences {
  default_date_range: "24h" | "7d" | "30d" | "90d";
  live_feed_enabled: boolean;
  compact_mode: boolean;
  export_format: "png" | "pdf" | "csv";
}

export interface AllSettings {
  api_keys: ApiKeyStatus[];
  models: ModelConfig[];
  rag_pipeline: RagPipelineConfig;
  anomaly: AnomalyConfig;
  preferences: AppPreferences;
}
