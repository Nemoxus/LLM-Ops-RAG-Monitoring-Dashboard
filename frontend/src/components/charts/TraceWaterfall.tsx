"use client";

import { useMemo } from "react";
import type { Span } from "@/types";

const SPAN_COLORS: Record<string, string> = {
  embedding: "var(--chart-blue)",
  retrieval: "var(--chart-purple)",
  rerank:    "var(--chart-orange)",
  llm_call:  "var(--chart-green)",
  postprocess: "var(--chart-yellow)",
};

export function TraceWaterfall({ spans, totalDuration }: { spans: Span[]; totalDuration: number }) {
  // Sort spans by start_offset_ms
  const sorted = useMemo(() => [...spans].sort((a, b) => a.start_offset_ms - b.start_offset_ms), [spans]);

  if (sorted.length === 0) {
    return <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>No span data available.</p>;
  }

  const maxDuration = Math.max(totalDuration, sorted[sorted.length - 1].start_offset_ms + sorted[sorted.length - 1].duration_ms);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {sorted.map((span) => {
        const leftPercent = (span.start_offset_ms / maxDuration) * 100;
        const widthPercent = Math.max((span.duration_ms / maxDuration) * 100, 0.5); // min width

        return (
          <div key={span.span_id} style={{ display: "flex", alignItems: "center", gap: 12, position: "relative" }}>
            <div style={{ width: 90, fontSize: 11, fontFamily: "monospace", color: "var(--text-secondary)", flexShrink: 0 }}>
              {span.span_type}
            </div>
            <div style={{ flex: 1, height: 24, position: "relative", background: "var(--bg-secondary)", borderRadius: 4, overflow: "hidden" }}>
              <div
                style={{
                  position: "absolute",
                  left: `${leftPercent}%`,
                  width: `${widthPercent}%`,
                  height: "100%",
                  background: SPAN_COLORS[span.span_type] ?? "var(--chart-gray)",
                  borderRadius: 4,
                  minWidth: 2,
                }}
              />
            </div>
            <div style={{ width: 50, fontSize: 11, fontFamily: "monospace", color: "var(--text-primary)", textAlign: "right", flexShrink: 0 }}>
              {span.duration_ms}ms
            </div>
          </div>
        );
      })}
    </div>
  );
}
