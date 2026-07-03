"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { NotionToggle } from "./NotionToggle";
import type { RagPipelineConfig } from "@/types/settings";

interface RagPipelineFormProps {
  initial: RagPipelineConfig;
  onSave: (cfg: RagPipelineConfig) => Promise<void>;
}

const EVALUATOR_OPTIONS = [
  { value: "heuristic",         label: "Self-evaluate (no external call)" },
  { value: "gemini-2.0-flash",  label: "Gemini 2.0 Flash" },
  { value: "gpt-4o-mini",       label: "GPT-4o Mini" },
];

const inputStyle: React.CSSProperties = {
  background: "var(--bg-tertiary)",
  border: "none",
  borderRadius: 6,
  padding: "8px 12px",
  fontSize: 14,
  color: "var(--text-primary)",
  outline: "none",
};

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 4 }}>{children}</p>
  );
}

function RowWrap({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ paddingBottom: 16, marginBottom: 16, borderBottom: "1px solid var(--border-subtle)" }}>
      {children}
    </div>
  );
}

export function RagPipelineForm({ initial, onSave }: RagPipelineFormProps) {
  const [cfg, setCfg] = useState<RagPipelineConfig>(initial);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const set = <K extends keyof RagPipelineConfig>(k: K, v: RagPipelineConfig[K]) =>
    setCfg((prev) => ({ ...prev, [k]: v }));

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
      {/* Top-K */}
      <RowWrap>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <p style={{ fontSize: 14, color: "var(--text-primary)", fontWeight: 500 }}>Top-K Documents</p>
            <SectionLabel>Number of document chunks retrieved per query</SectionLabel>
          </div>
          <input
            type="number"
            min={1} max={20} step={1}
            value={cfg.top_k}
            onChange={(e) => set("top_k", parseInt(e.target.value) || 5)}
            style={{ ...inputStyle, width: 72, textAlign: "center" }}
          />
        </div>
      </RowWrap>

      {/* Similarity Threshold */}
      <RowWrap>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 14, color: "var(--text-primary)", fontWeight: 500 }}>Similarity Threshold</p>
            <SectionLabel>Minimum cosine similarity score to include a chunk in context</SectionLabel>
            <input
              type="range"
              min={0} max={1} step={0.01}
              value={cfg.similarity_threshold}
              onChange={(e) => set("similarity_threshold", parseFloat(e.target.value))}
              style={{
                width: "100%",
                marginTop: 8,
                accentColor: "var(--accent-blue)",
                height: 4,
              }}
            />
          </div>
          <span style={{
            padding: "4px 10px",
            borderRadius: 6,
            background: "var(--bg-tertiary)",
            fontSize: 13,
            fontFamily: "monospace",
            fontWeight: 600,
            color: "var(--text-primary)",
            flexShrink: 0,
          }}>
            {cfg.similarity_threshold.toFixed(2)}
          </span>
        </div>
      </RowWrap>

      {/* Reranking */}
      <RowWrap>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <p style={{ fontSize: 14, color: "var(--text-primary)", fontWeight: 500 }}>Enable Reranking</p>
            <SectionLabel>Applies a cross-encoder reranker after initial retrieval. Increases latency by ~80ms.</SectionLabel>
          </div>
          <NotionToggle checked={cfg.reranking_enabled} onChange={(v) => set("reranking_enabled", v)} />
        </div>
      </RowWrap>

      {/* Evaluator Model */}
      <RowWrap>
        <p style={{ fontSize: 14, color: "var(--text-primary)", fontWeight: 500, marginBottom: 4 }}>Evaluator Model</p>
        <SectionLabel>Model used to score faithfulness and relevance after each response</SectionLabel>
        <select
          value={cfg.evaluator_model}
          onChange={(e) => set("evaluator_model", e.target.value)}
          style={{ ...inputStyle, marginTop: 8, width: "100%", cursor: "pointer" }}
        >
          {EVALUATOR_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </RowWrap>

      {/* Max Tokens */}
      <div style={{ paddingBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <p style={{ fontSize: 14, color: "var(--text-primary)", fontWeight: 500 }}>Max Response Tokens</p>
            <SectionLabel>Maximum number of tokens the LLM will generate per response</SectionLabel>
          </div>
          <input
            type="number"
            min={128} max={4096} step={64}
            value={cfg.max_tokens}
            onChange={(e) => set("max_tokens", parseInt(e.target.value) || 1024)}
            style={{ ...inputStyle, width: 90, textAlign: "center" }}
          />
        </div>
      </div>

      {/* Save */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 4 }}>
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
          {saving ? "Saving…" : "Save Pipeline Config"}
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
        <span style={{ fontSize: 12, color: "var(--text-tertiary)" }}>
          Changes take effect immediately — no server restart required.
        </span>
      </div>
    </div>
  );
}
