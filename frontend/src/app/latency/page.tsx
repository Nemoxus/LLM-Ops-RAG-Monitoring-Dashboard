"use client";

import { useEffect, useState, useRef } from "react";
import { Timer, Search, Filter } from "lucide-react";
import { TimeSeriesChart } from "@/components/charts/TimeSeriesChart";
import { LatencyHistogram } from "@/components/charts/LatencyHistogram";
import { TraceWaterfall } from "@/components/charts/TraceWaterfall";
import { fetchLatencyPercentiles, fetchTraces, fetchTrace } from "@/lib/api";
import { formatMs } from "@/lib/utils";
import type { LatencyPercentilesResponse, Trace, TraceListItem } from "@/types";
import { ExportButton } from "@/components/ExportButton";

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div
      style={{
        background: "var(--bg-primary)",
        border: "1px solid var(--border-default)",
        borderRadius: 8,
        padding: "20px 20px 16px",
      }}
    >
      <p
        style={{
          fontSize: 11,
          fontWeight: 500,
          color: "var(--text-secondary)",
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          marginBottom: 10,
        }}
      >
        {label}
      </p>
      <p style={{ fontSize: 30, fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.1 }}>
        {value}
      </p>
      {sub && (
        <p style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>{sub}</p>
      )}
    </div>
  );
}

export default function LatencyPage() {
  const [percentiles, setPercentiles] = useState<LatencyPercentilesResponse | null>(null);
  const [recentTraces, setRecentTraces] = useState<TraceListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const pageRef = useRef<HTMLDivElement>(null);
  
  // Histogram
  const [modelFilter, setModelFilter] = useState("");
  
  // Waterfall trace lookup
  const [traceIdInput, setTraceIdInput] = useState("");
  const [lookupTrace, setLookupTrace] = useState<Trace | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [perc, tracesData] = await Promise.all([
          fetchLatencyPercentiles("1h", 24),
          fetchTraces({ page: 1, page_size: 500 }), // large page for histogram, max 500
        ]);
        setPercentiles(perc);
        setRecentTraces(tracesData.traces);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleLookup = async () => {
    if (!traceIdInput.trim()) return;
    setLookupLoading(true);
    try {
      const trace = await fetchTrace(traceIdInput.trim());
      setLookupTrace(trace);
    } catch (e) {
      console.error(e);
      setLookupTrace(null);
    } finally {
      setLookupLoading(false);
    }
  };

  const chartData = (percentiles?.data ?? []).map((d) => ({
    timestamp: d.timestamp,
    p50: d.p50,
    p95: d.p95,
    p99: d.p99,
  }));

  const latestP50 = chartData.slice(-1)[0]?.p50 ?? 0;
  const latestP95 = chartData.slice(-1)[0]?.p95 ?? 0;
  const latestP99 = chartData.slice(-1)[0]?.p99 ?? 0;
  const avgP50 = chartData.length
      ? chartData.reduce((s, d) => s + d.p50, 0) / chartData.length
      : 0;

  return (
    <div style={{ padding: "36px 48px", minHeight: "100vh" }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          marginBottom: 32,
          borderBottom: "1px solid var(--border-default)",
          paddingBottom: 20,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <Timer size={18} style={{ color: "var(--chart-purple)" }} />
            <h1 style={{ fontSize: 30, fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.2 }}>
              Latency & Performance
            </h1>
          </div>
          <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            End-to-end timing breakdown across every stage of your LLM pipeline — last 24 hours
          </p>
        </div>
        <ExportButton targetRef={pageRef} csvData={recentTraces} filename="latency-report" />
      </div>

      <div ref={pageRef} style={{ padding: "4px" }}>
      {/* Stats */}
      <p
        style={{
          fontSize: 11, fontWeight: 500, color: "var(--text-secondary)",
          textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12,
        }}
      >
        Current Latency
      </p>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 12,
          marginBottom: 32,
        }}
      >
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              style={{ background: "var(--bg-primary)", border: "1px solid var(--border-default)", borderRadius: 8, padding: 20 }}
            >
              <div className="skeleton" style={{ height: 10, width: 80, marginBottom: 12 }} />
              <div className="skeleton" style={{ height: 28, width: 110 }} />
            </div>
          ))
        ) : (
          <>
            <StatCard label="P50 (Median)" value={formatMs(latestP50)} sub="last bucket" />
            <StatCard label="P95 Latency" value={formatMs(latestP95)} sub="last bucket" />
            <StatCard label="P99 Latency" value={formatMs(latestP99)} sub="last bucket" />
            <StatCard label="24h Avg P50" value={formatMs(avgP50)} sub="rolling average" />
          </>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 24, marginBottom: 32 }}>
        {/* Trend Chart */}
        <div>
          <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
            Latency Percentiles Trend
          </p>
          <TimeSeriesChart
            data={chartData}
            series={[
              { key: "p50", label: "P50 Latency", color: "var(--chart-purple)" },
              { key: "p95", label: "P95 Latency", color: "var(--chart-orange)" },
              { key: "p99", label: "P99 Latency", color: "var(--chart-red)" },
            ]}
            yFormatter={(v) => formatMs(v)}
            height={280}
            showBrush
          />
        </div>

        {/* Histogram */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
              Distribution
            </p>
            <select
              value={modelFilter}
              onChange={(e) => setModelFilter(e.target.value)}
              style={{ background: "transparent", border: "none", color: "var(--text-secondary)", fontSize: 11, outline: "none", cursor: "pointer" }}
            >
              <option value="">All models</option>
              <option value="gemini-2.0-flash">gemini-2.0-flash</option>
              <option value="gemini-1.5-pro">gemini-1.5-pro</option>
              <option value="gpt-4o-mini">gpt-4o-mini</option>
              <option value="mistral-7b-free">mistral-7b-free</option>
            </select>
          </div>
          <div style={{ background: "var(--bg-primary)", border: "1px solid var(--border-default)", borderRadius: 8, padding: 20 }}>
            {loading ? (
              <div className="skeleton" style={{ height: 240, width: "100%" }} />
            ) : (
              <LatencyHistogram traces={recentTraces as any[]} modelFilter={modelFilter} height={240} />
            )}
          </div>
        </div>
      </div>

      {/* Waterfall Viewer */}
      <div>
        <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
          Trace Waterfall Viewer
        </p>
        <div style={{ background: "var(--bg-primary)", border: "1px solid var(--border-default)", borderRadius: 8, padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
            <div style={{ position: "relative", width: 400 }}>
              <Search size={16} style={{ position: "absolute", left: 12, top: 10, color: "var(--text-tertiary)" }} />
              <input
                type="text"
                placeholder="Enter Trace ID (e.g. 550e8400-e29b-41d4-a716-446655440000)"
                value={traceIdInput}
                onChange={(e) => setTraceIdInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleLookup()}
                className="notion-input"
                style={{ width: "100%", paddingLeft: 36 }}
              />
            </div>
            <button
              onClick={handleLookup}
              disabled={lookupLoading}
              style={{
                padding: "8px 16px", background: "var(--chart-blue)", color: "#fff",
                border: "none", borderRadius: 6, fontSize: 13, fontWeight: 500, cursor: "pointer",
                opacity: lookupLoading ? 0.6 : 1
              }}
            >
              {lookupLoading ? "Searching..." : "Lookup"}
            </button>
          </div>

          {lookupTrace ? (
            <div>
              <div style={{ display: "flex", gap: 24, marginBottom: 20 }}>
                <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                  Model: <strong style={{ color: "var(--text-primary)" }}>{lookupTrace.model}</strong>
                </span>
                <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                  Total Latency: <strong style={{ color: "var(--text-primary)" }}>{formatMs(lookupTrace.total_latency_ms)}</strong>
                </span>
              </div>
              <TraceWaterfall spans={lookupTrace.spans ?? []} totalDuration={lookupTrace.total_latency_ms} />
            </div>
          ) : (
            <p style={{ fontSize: 13, color: "var(--text-secondary)", fontStyle: "italic" }}>
              Enter a valid Trace ID to visualize its execution spans.
            </p>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
