"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Loader2, Sparkles, Clock, Hash, ShieldCheck, ChevronDown } from "lucide-react";
import { runDemoQuery } from "@/lib/api";
import type { DemoQueryResponse } from "@/lib/api";

const AVAILABLE_MODELS = [
  { id: "gemini-2.0-flash",  label: "Gemma 4 26B",        provider: "OpenRouter (free)", color: "var(--chart-blue)" },
  { id: "llama-3.3-70b",     label: "Llama 3.3 70B",      provider: "OpenRouter (free)", color: "var(--chart-purple)" },
  { id: "qwen3-coder",       label: "Qwen 3 Coder",       provider: "OpenRouter (free)", color: "var(--chart-green)" },
  { id: "gemma-4-31b",       label: "Gemma 4 31B",        provider: "OpenRouter (free)", color: "var(--chart-orange)" },
];

const EXAMPLE_QUERIES = [
  "What is RAG and how does it work?",
  "Explain pgvector and cosine similarity",
  "How does UMAP dimensionality reduction work?",
  "What is hallucination detection in LLMs?",
];

export function LiveDemoPanel() {
  const [query, setQuery] = useState("");
  const [selectedModel, setSelectedModel] = useState(AVAILABLE_MODELS[0]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DemoQueryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async () => {
    const trimmed = query.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await runDemoQuery(trimmed, selectedModel.id);
      setResult(data);
    } catch (err: any) {
      const raw =
        err?.response?.data?.detail ??
        err?.message ??
        "";
      const isRateLimit = raw.includes("429") || raw.toLowerCase().includes("rate");
      const msg = isRateLimit
        ? "Rate limited by the model provider. Please wait ~15 seconds and try again, or pick a different model."
        : raw || "Something went wrong. Check your API keys.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div
      style={{
        background: "var(--bg-primary)",
        border: "1px solid var(--border-default)",
        borderRadius: 10,
        padding: 20,
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      {/* ── Header ─────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Sparkles size={16} style={{ color: "var(--chart-purple)" }} />
        <span
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: "var(--text-primary)",
          }}
        >
          Try it Live
        </span>
        <span
          style={{
            fontSize: 11,
            color: "var(--text-tertiary)",
            marginLeft: "auto",
          }}
        >
          Ask your knowledge base a question
        </span>
      </div>

      {/* ── Model Selector ──────────────────────────── */}
      <div style={{ position: "relative" }}>
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            width: "100%",
            padding: "8px 12px",
            background: "var(--bg-secondary)",
            border: "1px solid var(--border-default)",
            borderRadius: 6,
            cursor: "pointer",
            color: "var(--text-primary)",
            fontSize: 12,
          }}
        >
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: selectedModel.color,
              flexShrink: 0,
            }}
          />
          <span style={{ fontWeight: 500 }}>{selectedModel.label}</span>
          <span style={{ color: "var(--text-tertiary)", fontSize: 11 }}>
            · {selectedModel.provider}
          </span>
          <ChevronDown
            size={14}
            style={{
              marginLeft: "auto",
              color: "var(--text-tertiary)",
              transition: "transform 150ms",
              transform: dropdownOpen ? "rotate(180deg)" : "rotate(0deg)",
            }}
          />
        </button>

        <AnimatePresence>
          {dropdownOpen && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.12 }}
              style={{
                position: "absolute",
                top: "calc(100% + 4px)",
                left: 0,
                right: 0,
                background: "var(--bg-primary)",
                border: "1px solid var(--border-default)",
                borderRadius: 6,
                boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
                zIndex: 20,
                overflow: "hidden",
              }}
            >
              {AVAILABLE_MODELS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    setSelectedModel(m);
                    setDropdownOpen(false);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    width: "100%",
                    padding: "10px 12px",
                    background:
                      selectedModel.id === m.id
                        ? "var(--bg-secondary)"
                        : "transparent",
                    border: "none",
                    cursor: "pointer",
                    color: "var(--text-primary)",
                    fontSize: 12,
                    textAlign: "left",
                    transition: "background 100ms",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = "var(--bg-secondary)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background =
                      selectedModel.id === m.id
                        ? "var(--bg-secondary)"
                        : "transparent")
                  }
                >
                  <div
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: m.color,
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ fontWeight: 500 }}>{m.label}</span>
                  <span style={{ color: "var(--text-tertiary)", fontSize: 11 }}>
                    · {m.provider}
                  </span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Query Input ─────────────────────────────── */}
      <div style={{ display: "flex", gap: 8 }}>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask a question about your knowledge base…"
          disabled={loading}
          style={{
            flex: 1,
            padding: "10px 14px",
            background: "var(--bg-secondary)",
            border: "1px solid var(--border-default)",
            borderRadius: 6,
            color: "var(--text-primary)",
            fontSize: 13,
            outline: "none",
            transition: "border-color 150ms",
          }}
          onFocus={(e) =>
            (e.target.style.borderColor = "var(--chart-blue)")
          }
          onBlur={(e) =>
            (e.target.style.borderColor = "var(--border-default)")
          }
        />
        <button
          onClick={handleSubmit}
          disabled={(loading || query.trim().length === 0) ? true : undefined}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            padding: "10px 16px",
            background: loading
              ? "var(--bg-secondary)"
              : "var(--chart-blue)",
            color: loading ? "var(--text-tertiary)" : "#ffffff",
            border: "none",
            borderRadius: 6,
            fontSize: 12,
            fontWeight: 500,
            cursor: loading || !query.trim() ? "not-allowed" : "pointer",
            opacity: !query.trim() && !loading ? 0.5 : 1,
            transition: "all 150ms",
          }}
        >
          {loading ? (
            <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} />
          ) : (
            <Send size={14} />
          )}
          {loading ? "Thinking…" : "Send"}
        </button>
      </div>

      {/* ── Example Queries ────────────────────────── */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {EXAMPLE_QUERIES.map((eq) => (
          <button
            key={eq}
            onClick={() => {
              setQuery(eq);
              inputRef.current?.focus();
            }}
            style={{
              padding: "4px 10px",
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-default)",
              borderRadius: 12,
              color: "var(--text-secondary)",
              fontSize: 11,
              cursor: "pointer",
              transition: "all 120ms",
              whiteSpace: "nowrap",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = "var(--chart-blue)";
              e.currentTarget.style.color = "var(--text-primary)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "var(--border-default)";
              e.currentTarget.style.color = "var(--text-secondary)";
            }}
          >
            {eq}
          </button>
        ))}
      </div>

      {/* ── Error ──────────────────────────────────── */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            style={{
              padding: "10px 14px",
              borderRadius: 6,
              fontSize: 12,
              color: "var(--chart-red)",
              background: "rgba(239,68,68,0.08)",
              border: "1px solid rgba(239,68,68,0.2)",
            }}
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Result ─────────────────────────────────── */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            {/* Stats Row */}
            <div
              style={{
                display: "flex",
                gap: 16,
                flexWrap: "wrap",
                padding: "10px 14px",
                background: "var(--bg-secondary)",
                borderRadius: 6,
                fontSize: 11,
                color: "var(--text-secondary)",
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <Clock size={12} />
                {result.latency_ms}ms
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <Hash size={12} />
                {result.tokens_used} tokens
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <ShieldCheck size={12} />
                Faithfulness: {(result.faithfulness_score * 100).toFixed(0)}%
              </span>
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  color: result.hallucination_flag
                    ? "var(--chart-red)"
                    : "var(--chart-green)",
                }}
              >
                {result.hallucination_flag ? "⚠ Hallucination" : "✓ Grounded"}
              </span>
              <span
                style={{
                  marginLeft: "auto",
                  fontFamily: "monospace",
                  fontSize: 10,
                  color: "var(--text-tertiary)",
                }}
              >
                {result.trace_id.slice(0, 8)}…
              </span>
            </div>

            {/* Response Body */}
            <div
              style={{
                padding: "14px 16px",
                background: "var(--bg-secondary)",
                borderRadius: 6,
                fontSize: 13,
                lineHeight: 1.6,
                color: "var(--text-primary)",
                borderLeft: `3px solid ${selectedModel.color}`,
                maxHeight: 240,
                overflowY: "auto",
              }}
            >
              {result.response}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
