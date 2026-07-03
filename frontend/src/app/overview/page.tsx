"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { Activity, DollarSign, Timer, AlertTriangle, Sparkles, RefreshCw } from "lucide-react";
import { KPICard } from "@/components/dashboard/KPICard";
import { LiveFeed } from "@/components/dashboard/LiveFeed";
import { TimeSeriesChart } from "@/components/charts/TimeSeriesChart";
import { ActivityHeatmap } from "@/components/charts/ActivityHeatmap";
import { fetchKPISummary, fetchTimeSeries } from "@/lib/api";
import { formatMs, formatNumber } from "@/lib/utils";
import { LiveDemoPanel } from "@/components/dashboard/LiveDemoPanel";
import type { KPISummary, TimeSeriesResponse } from "@/types";
import { ExportButton } from "@/components/ExportButton";

// ─── Page header ──────────────────────────────────────────────────────────────
function PageHeader({ onRefresh, loading, targetRef, csvData }: { onRefresh: () => void; loading: boolean; targetRef?: React.RefObject<HTMLDivElement | null>; csvData?: any[] }) {
  return (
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
        <h1
          style={{
            fontSize: 30,
            fontWeight: 700,
            color: "var(--text-primary)",
            lineHeight: 1.2,
          }}
        >
          Overview
        </h1>
        <p style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4 }}>
          Real-time LLM pipeline health — last 24 hours
        </p>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        {targetRef && (
          <ExportButton targetRef={targetRef} csvData={csvData} filename="overview-report" />
        )}
        <button
          onClick={onRefresh}
          disabled={loading}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "6px 12px",
            background: "transparent",
            color: "var(--text-secondary)",
            border: "1px solid var(--border-default)",
            borderRadius: 6,
            fontSize: 12,
            fontWeight: 400,
            cursor: loading ? "not-allowed" : "pointer",
            opacity: loading ? 0.6 : 1,
            transition: "background 120ms ease",
          }}
          onMouseEnter={(e) => {
            if (!loading) (e.currentTarget as HTMLElement).style.backgroundColor = "var(--bg-secondary)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
          }}
        >
          <RefreshCw size={12} style={{ animation: loading ? "spin 1s linear infinite" : "none" }} />
          Refresh
        </button>
      </div>
    </div>
  );
}

function KPISkeleton() {
  return (
    <div
      style={{
        background: "var(--bg-primary)",
        border: "1px solid var(--border-default)",
        borderRadius: 8,
        padding: "20px 20px 16px",
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      <div className="skeleton" style={{ height: 10, width: 80 }} />
      <div className="skeleton" style={{ height: 28, width: 120 }} />
      <div className="skeleton" style={{ height: 10, width: 60 }} />
    </div>
  );
}

// ─── Section label ─────────────────────────────────────────────────────────
function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p
      style={{
        fontSize: 11,
        fontWeight: 500,
        color: "var(--text-secondary)",
        textTransform: "uppercase",
        letterSpacing: "0.06em",
        marginBottom: 12,
      }}
    >
      {children}
    </p>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function OverviewPage() {
  const [kpi, setKpi] = useState<KPISummary | null>(null);
  const [requestSeries, setRequestSeries] = useState<TimeSeriesResponse | null>(null);
  const [heatmapData, setHeatmapData] = useState<{ date: string; value: number }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [kpiData, reqSeries] = await Promise.all([
        fetchKPISummary(),
        fetchTimeSeries("requests", "1h", 24),
      ]);
      setKpi(kpiData);
      setRequestSeries(reqSeries);
      const dailySeries = await fetchTimeSeries("requests", "1d", 90);
      setHeatmapData(
        dailySeries.data.map((d) => ({
          date: d.timestamp.slice(0, 10),
          value: Math.round(d.value),
        }))
      );
    } catch (err) {
      console.error(err);
      setError("Failed to load data. Is the backend running on port 8000?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 60_000);
    return () => clearInterval(interval);
  }, [loadData]);

  const chartData = (requestSeries?.data ?? []).map((d) => ({
    timestamp: d.timestamp,
    requests: d.value,
  }));

  return (
    <div style={{ padding: "36px 48px", minHeight: "100vh" }}>
      <PageHeader 
        onRefresh={loadData} 
        loading={loading} 
        targetRef={pageRef}
        csvData={chartData} 
      />

      <div ref={pageRef} style={{ padding: "4px" }}>
        {/* Error banner */}
      {error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={{
            marginBottom: 24,
            padding: "10px 16px",
            borderRadius: 6,
            fontSize: 13,
            color: "var(--chart-red)",
            border: "1px solid var(--chart-red-fill)",
            backgroundColor: "var(--chart-red-fill)",
          }}
        >
          ⚠ {error}
        </motion.div>
      )}

      {/* ── KPI Cards ─────────────────────────────────────────────────────── */}
      <section aria-label="Key metrics" style={{ marginBottom: 32 }}>
        <SectionLabel>Key Metrics · Last 24h</SectionLabel>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 12,
          }}
        >
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => <KPISkeleton key={i} />)
          ) : kpi ? (
            <>
              <KPICard
                title="Total Requests"
                value={kpi.total_requests_24h}
                formatter={formatNumber}
                subtitle="last 24 hours"
                accentColor="var(--chart-blue)"
                icon={<Activity size={14} />}
                sparklineData={chartData.slice(-12).map((d) => d.requests)}
                delay={0}
              />
              <KPICard
                title="P50 Latency"
                value={kpi.avg_latency_p50}
                formatter={formatMs}
                subtitle={`P95: ${formatMs(kpi.avg_latency_p95)}`}
                accentColor="var(--chart-purple)"
                icon={<Timer size={14} />}
                delay={0.06}
              />
              <KPICard
                title="Total Cost"
                value={kpi.total_cost_24h}
                formatter={(n) => `$${n.toFixed(3)}`}
                subtitle="last 24 hours"
                accentColor="var(--chart-yellow)"
                icon={<DollarSign size={14} />}
                delay={0.12}
              />
              <KPICard
                title="Error Rate"
                value={kpi.error_rate_24h * 100}
                formatter={(n) => `${n.toFixed(2)}%`}
                subtitle="errors + timeouts"
                accentColor="var(--chart-red)"
                icon={<AlertTriangle size={14} />}
                trendInverse
                delay={0.18}
              />
              <KPICard
                title="Avg Faithfulness"
                value={kpi.avg_faithfulness * 100}
                formatter={(n) => `${n.toFixed(1)}%`}
                subtitle="RAG quality score"
                accentColor="var(--chart-green)"
                icon={<Sparkles size={14} />}
                delay={0.24}
              />
            </>
          ) : null}
        </div>
      </section>

      {/* ── Requests over time ─────────────────────────────────────────────── */}
      <section aria-label="Requests over time" style={{ marginBottom: 24 }}>
        <SectionLabel>Requests per Hour · Last 24h</SectionLabel>
        <TimeSeriesChart
          data={chartData}
          series={[{ key: "requests", label: "Requests", color: "var(--chart-blue)" }]}
          yFormatter={(v) => formatNumber(v)}
          height={240}
          showBrush
        />
      </section>

      {/* ── Try it Live ────────────────────────────────────────────────────── */}
      <section aria-label="Live demo" style={{ marginBottom: 24 }}>
        <SectionLabel>Try it Live · Multi-Model RAG</SectionLabel>
        <LiveDemoPanel />
      </section>

      {/* ── Bottom row ─────────────────────────────────────────────────────── */}
      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
          gap: 16,
        }}
      >
        <div>
          <SectionLabel>90-Day Request Activity</SectionLabel>
          <ActivityHeatmap
            data={heatmapData}
            days={90}
            title="Request Activity"
            valueLabel="requests"
          />
        </div>
        <div>
          <SectionLabel>Live Request Feed</SectionLabel>
          <LiveFeed />
        </div>
      </section>
      </div>
    </div>
  );
}
