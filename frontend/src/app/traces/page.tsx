"use client";

import { useEffect, useState, useCallback } from "react";
import { Search, ChevronLeft, ChevronRight, Filter, Calendar } from "lucide-react";
import { fetchTraces, fetchTrace } from "@/lib/api";
import { formatMs, formatUSD } from "@/lib/utils";
import { TraceDrawer } from "@/components/traces/TraceDrawer";
import type { PaginatedTraces, Trace } from "@/types";

const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  success: { bg: "var(--chart-green-fill)",  color: "var(--chart-green)"  },
  error:   { bg: "var(--chart-red-fill)",    color: "var(--chart-red)"    },
  timeout: { bg: "var(--chart-yellow-fill)", color: "var(--chart-yellow)" },
};

const MODEL_COLORS: Record<string, string> = {
  "gemini-2.0-flash": "var(--chart-blue)",
  "gemini-1.5-pro":   "var(--chart-purple)",
  "gpt-4o-mini":      "var(--chart-green)",
  "gpt-4o":           "var(--chart-yellow)",
  "mistral-7b-free":  "var(--chart-orange)",
};

export default function TracesPage() {
  const [data, setData] = useState<PaginatedTraces | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [model, setModel] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  
  // Drawer
  const [selectedTraceId, setSelectedTraceId] = useState<string | null>(null);
  const [fullTrace, setFullTrace] = useState<Trace | null>(null);

  const PAGE_SIZE = 20;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchTraces({
        page,
        page_size: PAGE_SIZE,
        status: status || undefined,
        model: model || undefined,
        date_from: dateFrom ? new Date(dateFrom).toISOString() : undefined,
        date_to: dateTo ? new Date(dateTo).toISOString() : undefined,
      });
      setData(result);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page, status, model, dateFrom, dateTo]);

  useEffect(() => { load(); }, [load]);

  // Load full trace when drawer opens
  useEffect(() => {
    if (!selectedTraceId) {
      setFullTrace(null);
      return;
    }
    fetchTrace(selectedTraceId).then(setFullTrace).catch(console.error);
  }, [selectedTraceId]);

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 1;
  const traces = data?.traces ?? [];

  return (
    <div style={{ padding: "36px 48px", minHeight: "100vh" }}>
      {/* Header */}
      <div style={{ marginBottom: 32, borderBottom: "1px solid var(--border-default)", paddingBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <Search size={18} style={{ color: "var(--accent-blue)" }} />
          <h1 style={{ fontSize: 30, fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.2 }}>
            Trace Explorer
          </h1>
        </div>
        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
          Inspect individual request traces across your LLM pipeline
        </p>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--bg-primary)", padding: "4px 8px", borderRadius: 6, border: "1px solid var(--border-default)" }}>
          <Filter size={14} style={{ color: "var(--text-secondary)" }} />
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            style={{ background: "transparent", border: "none", color: "var(--text-primary)", fontSize: 13, outline: "none" }}
          >
            <option value="">All statuses</option>
            <option value="success">Success</option>
            <option value="error">Error</option>
            <option value="timeout">Timeout</option>
          </select>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--bg-primary)", padding: "4px 8px", borderRadius: 6, border: "1px solid var(--border-default)" }}>
          <select
            value={model}
            onChange={(e) => { setModel(e.target.value); setPage(1); }}
            style={{ background: "transparent", border: "none", color: "var(--text-primary)", fontSize: 13, outline: "none" }}
          >
            <option value="">All models</option>
            <option value="gemini-2.0-flash">gemini-2.0-flash</option>
            <option value="gemini-1.5-pro">gemini-1.5-pro</option>
            <option value="gpt-4o-mini">gpt-4o-mini</option>
            <option value="mistral-7b-free">mistral-7b-free</option>
          </select>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--bg-primary)", padding: "4px 8px", borderRadius: 6, border: "1px solid var(--border-default)" }}>
          <Calendar size={14} style={{ color: "var(--text-secondary)" }} />
          <input 
            type="date" 
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            style={{ background: "transparent", border: "none", color: "var(--text-primary)", fontSize: 13, outline: "none" }}
          />
          <span style={{ color: "var(--text-tertiary)" }}>→</span>
          <input 
            type="date" 
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            style={{ background: "transparent", border: "none", color: "var(--text-primary)", fontSize: 13, outline: "none" }}
          />
        </div>

        {data && (
          <span style={{ fontSize: 12, color: "var(--text-secondary)", marginLeft: "auto" }}>
            {data.total.toLocaleString()} traces
          </span>
        )}
      </div>

      {/* Table */}
      <div
        style={{
          background: "var(--bg-primary)",
          border: "1px solid var(--border-default)",
          borderRadius: 8,
          overflow: "hidden",
          marginBottom: 16,
        }}
      >
        <table className="notion-table" style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left" }}>Trace ID</th>
              <th style={{ textAlign: "left" }}>Status</th>
              <th style={{ textAlign: "left" }}>Model</th>
              <th style={{ textAlign: "left" }}>Endpoint</th>
              <th style={{ textAlign: "right" }}>Latency</th>
              <th style={{ textAlign: "right" }}>Cost</th>
              <th style={{ textAlign: "right" }}>Tokens</th>
              <th style={{ textAlign: "left" }}>Time</th>
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 8 }).map((_, j) => (
                      <td key={j}>
                        <div className="skeleton" style={{ height: 10, width: j === 0 ? 100 : 60 }} />
                      </td>
                    ))}
                  </tr>
                ))
              : traces.map((trace) => {
                  const ss = STATUS_STYLE[trace.status] ?? STATUS_STYLE.success;
                  return (
                    <tr 
                      key={trace.trace_id}
                      onClick={() => setSelectedTraceId(trace.trace_id)}
                      style={{ cursor: "pointer", transition: "background 120ms ease" }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-secondary)")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                    >
                      <td>
                        <span style={{ fontFamily: "monospace", fontSize: 12, color: "var(--accent-blue)" }}>
                          {String(trace.trace_id).slice(0, 8)}…
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            padding: "2px 8px",
                            borderRadius: 100,
                            fontSize: 11,
                            fontWeight: 500,
                            background: ss.bg,
                            color: ss.color,
                          }}
                        >
                          {trace.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <div
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: "50%",
                              background: MODEL_COLORS[trace.model] ?? "var(--chart-gray)",
                              flexShrink: 0,
                            }}
                          />
                          <span style={{ fontSize: 12, fontFamily: "monospace" }}>
                            {trace.model.split("-").slice(0, 2).join("-")}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span style={{ fontSize: 12, fontFamily: "monospace", color: "var(--text-secondary)" }}>
                          {trace.endpoint}
                        </span>
                      </td>
                      <td style={{ textAlign: "right", fontFamily: "monospace", fontSize: 13 }}>
                        {formatMs(trace.total_latency_ms)}
                      </td>
                      <td style={{ textAlign: "right", fontFamily: "monospace", fontSize: 13 }}>
                        {formatUSD(Number(trace.total_cost_usd))}
                      </td>
                      <td style={{ textAlign: "right", fontFamily: "monospace", fontSize: 13, color: "var(--text-secondary)" }}>
                        {((trace.prompt_tokens ?? 0) + (trace.completion_tokens ?? 0)).toLocaleString()}
                      </td>
                      <td style={{ fontSize: 12, color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                        {new Date(trace.timestamp).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
        <button
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page === 1 || loading}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            padding: "5px 12px",
            background: "transparent",
            border: "1px solid var(--border-default)",
            borderRadius: 6,
            fontSize: 13,
            color: page === 1 ? "var(--text-tertiary)" : "var(--text-primary)",
            cursor: page === 1 ? "not-allowed" : "pointer",
          }}
        >
          <ChevronLeft size={14} /> Prev
        </button>
        <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>
          Page {page} of {totalPages}
        </span>
        <button
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page === totalPages || loading}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            padding: "5px 12px",
            background: "transparent",
            border: "1px solid var(--border-default)",
            borderRadius: 6,
            fontSize: 13,
            color: page === totalPages ? "var(--text-tertiary)" : "var(--text-primary)",
            cursor: page === totalPages ? "not-allowed" : "pointer",
          }}
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
      
      {/* Trace Drawer */}
      <TraceDrawer
        isOpen={!!selectedTraceId}
        onClose={() => setSelectedTraceId(null)}
        trace={fullTrace}
      />
    </div>
  );
}

