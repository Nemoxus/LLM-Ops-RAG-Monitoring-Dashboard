"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { NotionSegmented } from "./NotionSegmented";
import type { AnomalyConfig, AnomalyThreshold } from "@/types/settings";

interface AnomalyThresholdTableProps {
  initial: AnomalyConfig;
  onSave: (cfg: AnomalyConfig) => Promise<void>;
}

const SEVERITY_OPTIONS = [
  { value: "info",     label: "Info",     activeColor: "var(--accent-blue)", activeBg: "var(--accent-blue-soft)" },
  { value: "warning",  label: "Warning",  activeColor: "#D97706",            activeBg: "rgba(217,119,6,0.12)" },
  { value: "critical", label: "Critical", activeColor: "#E03E3E",            activeBg: "rgba(224,62,62,0.12)" },
];

const INTERVAL_OPTIONS = ["1", "5", "15", "30"];
const WINDOW_OPTIONS   = [
  { value: "1",  label: "1 hour" },
  { value: "6",  label: "6 hours" },
  { value: "24", label: "24 hours (default)" },
  { value: "168", label: "7 days" },
];

const inputStyle: React.CSSProperties = {
  background: "var(--bg-tertiary)",
  border: "none",
  borderRadius: 6,
  padding: "6px 8px",
  fontSize: 13,
  color: "var(--text-primary)",
  outline: "none",
  width: 80,
  textAlign: "center" as const,
};

const selectStyle: React.CSSProperties = {
  background: "var(--bg-tertiary)",
  border: "none",
  borderRadius: 6,
  padding: "7px 10px",
  fontSize: 13,
  color: "var(--text-primary)",
  outline: "none",
  cursor: "pointer",
};

export function AnomalyThresholdTable({ initial, onSave }: AnomalyThresholdTableProps) {
  const [cfg, setCfg] = useState<AnomalyConfig>(initial);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const updateThreshold = (idx: number, patch: Partial<AnomalyThreshold>) => {
    setCfg((prev) => ({
      ...prev,
      thresholds: prev.thresholds.map((t, i) => i === idx ? { ...t, ...patch } : t),
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(cfg);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <p style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 16, lineHeight: 1.6 }}>
        The anomaly detector runs every {cfg.job_interval_minutes} minute{cfg.job_interval_minutes === 1 ? "" : "s"}.
        It flags data points that exceed these z-score thresholds relative to the recent rolling window.
      </p>

      {/* Column headers */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 130px 1fr",
        gap: 8,
        padding: "6px 0",
        borderBottom: "1px solid var(--border-default)",
        marginBottom: 4,
      }}>
        {["Metric", "Z-Score Threshold", "Severity"].map((h) => (
          <span key={h} style={{
            fontSize: 11,
            fontWeight: 500,
            color: "var(--text-secondary)",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}>{h}</span>
        ))}
      </div>

      {/* Rows */}
      {cfg.thresholds.map((row, idx) => (
        <div
          key={row.metric}
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 130px 1fr",
            gap: 8,
            alignItems: "center",
            padding: "10px 0",
            borderBottom: "1px solid var(--border-subtle)",
          }}
        >
          <span style={{ fontSize: 14, color: "var(--text-primary)" }}>{row.metric}</span>
          <input
            type="number"
            min={1.0} max={5.0} step={0.1}
            value={row.z_score_threshold}
            onChange={(e) => updateThreshold(idx, { z_score_threshold: parseFloat(e.target.value) || 2.5 })}
            style={inputStyle}
          />
          <NotionSegmented
            options={SEVERITY_OPTIONS}
            value={row.severity}
            onChange={(v) => updateThreshold(idx, { severity: v as AnomalyThreshold["severity"] })}
            small
          />
        </div>
      ))}

      {/* Job Interval + Rolling Window */}
      <div style={{ display: "flex", gap: 24, marginTop: 20 }}>
        <div>
          <p style={{ fontSize: 13, color: "var(--text-primary)", fontWeight: 500, marginBottom: 6 }}>Anomaly Job Interval</p>
          <select
            style={selectStyle}
            value={String(cfg.job_interval_minutes)}
            onChange={(e) => setCfg((p) => ({ ...p, job_interval_minutes: parseInt(e.target.value) }))}
          >
            {INTERVAL_OPTIONS.map((v) => (
              <option key={v} value={v}>{v} minute{v === "1" ? "" : "s"}{v === "5" ? " (default)" : ""}</option>
            ))}
          </select>
        </div>
        <div>
          <p style={{ fontSize: 13, color: "var(--text-primary)", fontWeight: 500, marginBottom: 6 }}>Rolling Window</p>
          <select
            style={selectStyle}
            value={String(cfg.rolling_window_hours)}
            onChange={(e) => setCfg((p) => ({ ...p, rolling_window_hours: parseInt(e.target.value) }))}
          >
            {WINDOW_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Save */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 20 }}>
        <button
          onClick={handleSave}
          disabled={saving}
          style={{
            padding: "7px 14px",
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 500,
            color: "#fff",
            background: "var(--accent-blue)",
            border: "none",
            cursor: saving ? "not-allowed" : "pointer",
          }}
        >
          {saving ? "Saving…" : "Save Detection Config"}
        </button>
        <AnimatePresence>
          {savedToast && (
            <motion.span
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              style={{ fontSize: 12, color: "#4CAF6E", fontWeight: 500 }}
            >
              Saved ✓
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
