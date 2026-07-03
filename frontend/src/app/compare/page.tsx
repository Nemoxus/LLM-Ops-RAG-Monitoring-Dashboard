"use client";

import { GitCompare, BarChart2 } from "lucide-react";

const MODEL_INFO = [
  { name: "gemini-2.0-flash", color: "var(--chart-blue)",   p50: "~245ms", errorRate: "~1.5%", costPer1k: "$0.0002" },
  { name: "gemini-1.5-pro",   color: "var(--chart-purple)", p50: "~890ms", errorRate: "~1.2%", costPer1k: "$0.0014" },
  { name: "gpt-4o-mini",      color: "var(--chart-green)",  p50: "~310ms", errorRate: "~1.8%", costPer1k: "$0.0002" },
  { name: "mistral-7b-free",  color: "var(--chart-orange)", p50: "~420ms", errorRate: "~2.1%", costPer1k: "$0.0000" },
];

const METRICS = ["P50 Latency", "Error Rate", "Cost/1K tokens", "Faithfulness"];

export default function ComparePage() {
  return (
    <div style={{ padding: "36px 48px", minHeight: "100vh" }}>
      <div style={{ marginBottom: 32, borderBottom: "1px solid var(--border-default)", paddingBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <GitCompare size={18} style={{ color: "var(--accent-blue)" }} />
          <h1 style={{ fontSize: 30, fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.2 }}>
            A/B Model Comparison
          </h1>
        </div>
        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
          Side-by-side performance comparison across your LLM models — last 90 days
        </p>
      </div>

      <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
        Model Overview
      </p>

      {/* Model cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginBottom: 32 }}>
        {MODEL_INFO.map((m) => (
          <div
            key={m.name}
            style={{
              background: "var(--bg-primary)",
              border: "1px solid var(--border-default)",
              borderRadius: 8,
              padding: "20px 20px 16px",
              borderTop: `3px solid ${m.color}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: m.color }} />
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)", fontFamily: "monospace" }}>
                {m.name}
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[
                { label: "P50 Latency", val: m.p50 },
                { label: "Error Rate",  val: m.errorRate },
                { label: "Cost/1K tkn", val: m.costPer1k },
              ].map((row) => (
                <div key={row.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{row.label}</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)", fontFamily: "monospace" }}>
                    {row.val}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Comparison table */}
      <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
        Detailed Comparison
      </p>
      <div
        style={{
          background: "var(--bg-primary)",
          border: "1px solid var(--border-default)",
          borderRadius: 8,
          overflow: "hidden",
        }}
      >
        <table className="notion-table" style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left" }}>Metric</th>
              {MODEL_INFO.map((m) => (
                <th key={m.name} style={{ textAlign: "right" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 5 }}>
                    <div style={{ width: 7, height: 7, borderRadius: "50%", background: m.color }} />
                    {m.name.split("-").slice(0, 2).join("-")}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ fontWeight: 500, color: "var(--text-secondary)", fontSize: 13 }}>P50 Latency</td>
              {MODEL_INFO.map((m) => <td key={m.name} style={{ textAlign: "right", fontFamily: "monospace" }}>{m.p50}</td>)}
            </tr>
            <tr>
              <td style={{ fontWeight: 500, color: "var(--text-secondary)", fontSize: 13 }}>Error Rate</td>
              {MODEL_INFO.map((m) => <td key={m.name} style={{ textAlign: "right", fontFamily: "monospace" }}>{m.errorRate}</td>)}
            </tr>
            <tr>
              <td style={{ fontWeight: 500, color: "var(--text-secondary)", fontSize: 13 }}>Cost / 1K tokens</td>
              {MODEL_INFO.map((m) => <td key={m.name} style={{ textAlign: "right", fontFamily: "monospace" }}>{m.costPer1k}</td>)}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Coming soon note */}
      <div
        style={{
          marginTop: 24,
          padding: "16px 20px",
          background: "var(--accent-blue-soft)",
          border: "1px solid var(--border-default)",
          borderRadius: 8,
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}
      >
        <BarChart2 size={16} style={{ color: "var(--accent-blue)", flexShrink: 0 }} />
        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
          <strong style={{ color: "var(--accent-blue)" }}>Live comparison charts</strong> — grouped bar charts, prompt-level diffs, and statistical significance tests are coming next. The table above shows representative values from the seeded 90-day dataset.
        </p>
      </div>
    </div>
  );
}
