"use client";

import { useState } from "react";
import { X, Search, Copy, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { TraceWaterfall } from "@/components/charts/TraceWaterfall";
import type { Trace } from "@/types";

interface TraceDrawerProps {
  trace: Trace | null;
  isOpen: boolean;
  onClose: () => void;
}

export function TraceDrawer({ trace, isOpen, onClose }: TraceDrawerProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !trace) return null;

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(trace.trace_id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const totalTokens = (trace.prompt_tokens ?? 0) + (trace.completion_tokens ?? 0);
  const promptPct = totalTokens > 0 ? (trace.prompt_tokens / totalTokens) * 100 : 0;
  const compPct = totalTokens > 0 ? (trace.completion_tokens / totalTokens) * 100 : 0;

  const eval_data = trace.evaluations?.[0];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: "fixed",
              top: 0, left: 0, right: 0, bottom: 0,
              backgroundColor: "rgba(0,0,0,0.4)",
              zIndex: 40,
              backdropFilter: "blur(2px)",
            }}
          />
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            style={{
              position: "fixed",
              top: 0, right: 0, bottom: 0,
              width: 500,
              backgroundColor: "var(--bg-primary)",
              borderLeft: "1px solid var(--border-default)",
              boxShadow: "-4px 0 24px rgba(0,0,0,0.1)",
              zIndex: 50,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Header */}
            <div style={{ padding: "20px 24px", borderBottom: "1px solid var(--border-default)", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: "var(--bg-primary)", zIndex: 10 }}>
              <div>
                <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>
                  Trace Explorer
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <h2 style={{ fontSize: 18, fontWeight: 600, color: "var(--text-primary)", fontFamily: "monospace" }}>
                    {trace.trace_id.split("-")[0]}...
                  </h2>
                  <button 
                    onClick={handleCopy}
                    style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-default)", borderRadius: 6, width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-secondary)", cursor: "pointer", transition: "all 0.2s" }}
                    title="Copy full Trace ID"
                  >
                    {copied ? <Check size={14} color="var(--chart-green)" /> : <Copy size={14} />}
                  </button>
                </div>
              </div>
              <button onClick={onClose} style={{ background: "transparent", border: "none", color: "var(--text-secondary)", cursor: "pointer", padding: 4 }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 32 }}>
              {/* Info Grid */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <p style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Model</p>
                  <p style={{ fontSize: 13, color: "var(--text-primary)", fontFamily: "monospace" }}>{trace.model}</p>
                </div>
                <div>
                  <p style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Status</p>
                  <p style={{ fontSize: 13, color: trace.status === 'error' ? "var(--chart-red)" : "var(--chart-green)" }}>{trace.status}</p>
                </div>
                <div>
                  <p style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Total Latency</p>
                  <p style={{ fontSize: 13, color: "var(--text-primary)", fontFamily: "monospace" }}>{trace.total_latency_ms}ms</p>
                </div>
                <div>
                  <p style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Total Cost</p>
                  <p style={{ fontSize: 13, color: "var(--text-primary)", fontFamily: "monospace" }}>${trace.total_cost_usd.toFixed(4)}</p>
                </div>
              </div>

              {/* Tokens */}
              <div>
                <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
                  Token Usage ({totalTokens.toLocaleString()})
                </p>
                <div style={{ display: "flex", height: 12, borderRadius: 6, overflow: "hidden", marginBottom: 8 }}>
                  <div style={{ width: `${promptPct}%`, background: "var(--chart-purple)" }} />
                  <div style={{ width: `${compPct}%`, background: "var(--chart-green)" }} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text-secondary)" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 4 }}><div style={{ width: 8, height: 8, borderRadius: 2, background: "var(--chart-purple)" }}/> Prompt ({trace.prompt_tokens})</span>
                  <span style={{ display: "flex", alignItems: "center", gap: 4 }}><div style={{ width: 8, height: 8, borderRadius: 2, background: "var(--chart-green)" }}/> Completion ({trace.completion_tokens})</span>
                </div>
              </div>

              {/* Waterfall */}
              <div>
                <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
                  Execution Timeline
                </p>
                <TraceWaterfall spans={trace.spans ?? []} totalDuration={trace.total_latency_ms} />
              </div>

              {/* Evaluations */}
              {eval_data && (
                <div>
                  <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
                    Quality Evaluation
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12, background: "var(--bg-secondary)", padding: 16, borderRadius: 8 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 13, color: "var(--text-primary)" }}>Faithfulness</span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>{((eval_data.faithfulness_score ?? 0)*100).toFixed(0)}%</span>
                    </div>
                    <div style={{ width: "100%", height: 6, background: "var(--bg-tertiary)", borderRadius: 3, overflow: "hidden" }}>
                      <div style={{ width: `${(eval_data.faithfulness_score ?? 0)*100}%`, height: "100%", background: "var(--chart-green)" }} />
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                      <span style={{ fontSize: 13, color: "var(--text-primary)" }}>Hallucination Flag</span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: eval_data.hallucination_flag ? "var(--chart-red)" : "var(--chart-green)" }}>
                        {eval_data.hallucination_flag ? "Yes" : "No"}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Retrievals */}
              {trace.retrievals && trace.retrievals.length > 0 && (
                <div>
                  <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
                    Context Retrieved ({trace.retrievals[0].top_k} documents)
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {trace.retrievals[0].retrieved_doc_ids.map((docId, idx) => (
                      <div key={docId} style={{ background: "var(--bg-secondary)", padding: "10px 14px", borderRadius: 6, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <Search size={14} style={{ color: "var(--text-tertiary)" }} />
                          <span style={{ fontSize: 12, fontFamily: "monospace", color: "var(--text-primary)" }}>{docId.split("-")[0]}...</span>
                        </div>
                        <span style={{ fontSize: 12, color: "var(--chart-blue)", fontWeight: 500 }}>
                          {(trace.retrievals![0].similarity_scores[idx] * 100).toFixed(1)}% match
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
