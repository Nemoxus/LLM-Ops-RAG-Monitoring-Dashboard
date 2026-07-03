"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { Sparkles, TrendingUp, TrendingDown, AlertTriangle, BarChart2 } from "lucide-react";
import { fetchQualitySummary, fetchQualityScatter, fetchTimeSeries } from "@/lib/api";
import { TimeSeriesChart } from "@/components/charts/TimeSeriesChart";
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  BarChart,
  Bar,
  Cell,
  Legend,
} from "recharts";
import type { QualitySummary, QualityScatterPoint, TimeSeriesResponse } from "@/types";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { ExportButton } from "@/components/ExportButton";

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({
  label, value, sub, icon, color, delay = 0,
}: {
  label: string; value: string; sub?: string;
  icon: React.ReactNode; color: string; delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      style={{
        background: "var(--bg-primary)",
        border: "1px solid var(--border-default)",
        borderRadius: 8,
        padding: "20px 20px 16px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <div style={{ color }}>{icon}</div>
        <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
          {label}
        </p>
      </div>
      <p style={{ fontSize: 32, fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.1 }}>{value}</p>
      {sub && <p style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>{sub}</p>}
    </motion.div>
  );
}

// ─── Scatter Tooltip ──────────────────────────────────────────────────────────
function ScatterTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: QualityScatterPoint }> }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div
      style={{
        background: "var(--bg-tertiary)",
        border: "1px solid var(--border-default)",
        borderRadius: 6,
        padding: "10px 14px",
        fontSize: 12,
        color: "var(--text-primary)",
        minWidth: 180,
      }}
    >
      <p style={{ color: "var(--text-secondary)", marginBottom: 6, fontSize: 11 }}>
        {d.trace_id.slice(0, 8)}...
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <span>Similarity: <strong>{(d.similarity_score * 100).toFixed(1)}%</strong></span>
        <span>Faithfulness: <strong>{(d.faithfulness_score * 100).toFixed(1)}%</strong></span>
        <span style={{
          display: "inline-block", marginTop: 4,
          background: d.status === "success" ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
          color: d.status === "success" ? "#10b981" : "#ef4444",
          padding: "2px 8px", borderRadius: 4, fontSize: 11,
        }}>{d.status}</span>
      </div>
    </div>
  );
}

// ─── Hallucination Histogram ──────────────────────────────────────────────────
function HallucinationBins({ points }: { points: QualityScatterPoint[] }) {
  const bins = useMemo(() => {
    const buckets = [
      { label: "0–20%", min: 0, max: 0.2 },
      { label: "20–40%", min: 0.2, max: 0.4 },
      { label: "40–60%", min: 0.4, max: 0.6 },
      { label: "60–80%", min: 0.6, max: 0.8 },
      { label: "80–100%", min: 0.8, max: 1.01 },
    ];
    return buckets.map((b) => ({
      label: b.label,
      count: points.filter((p) => p.faithfulness_score >= b.min && p.faithfulness_score < b.max).length,
    }));
  }, [points]);

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={bins} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" vertical={false} />
        <XAxis dataKey="label" tick={{ fill: "var(--text-secondary)", fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fill: "var(--text-secondary)", fontSize: 11 }} tickLine={false} axisLine={false} width={36} />
        <Tooltip
          contentStyle={{ background: "var(--bg-tertiary)", border: "1px solid var(--border-default)", borderRadius: 6, fontSize: 12 }}
          labelStyle={{ color: "var(--text-secondary)" }}
          itemStyle={{ color: "var(--text-primary)" }}
        />
        <Bar dataKey="count" name="Traces" radius={[4, 4, 0, 0]}>
          {bins.map((b, i) => (
            <Cell
              key={i}
              fill={
                i === 0 ? "#ef4444"
                : i === 1 ? "#f97316"
                : i === 2 ? "#eab308"
                : i === 3 ? "#84cc16"
                : "#10b981"
              }
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function QualityPage() {
  const [summary, setSummary] = useState<QualitySummary | null>(null);
  const [scatter, setScatter] = useState<QualityScatterPoint[]>([]);
  const [faithSeries, setFaithSeries] = useState<TimeSeriesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [q, sc, fs] = await Promise.all([
          fetchQualitySummary(),
          fetchQualityScatter(),
          fetchTimeSeries("faithfulness", "1d", 720), // 30 days
        ]);
        setSummary(q);
        setScatter(sc);
        setFaithSeries(fs);
      } catch (e) {
        console.error(e);
        setError("Could not load quality data. Is the backend running?");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // Split scatter by status for coloring
  const successPoints = scatter.filter((p) => p.status === "success");
  const errorPoints = scatter.filter((p) => p.status === "error");
  const timeoutPoints = scatter.filter((p) => p.status === "timeout");

  // Faithfulness trend chart data
  const chartData = (faithSeries?.data ?? []).map((d) => ({
    timestamp: d.timestamp,
    faithfulness: d.value,
  }));

  // Flag: high similarity but low faithfulness = RAG failure outliers
  const outliers = scatter.filter((p) => p.similarity_score > 0.7 && p.faithfulness_score < 0.5);

  return (
    <div style={{ padding: "36px 48px", minHeight: "100vh" }}>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 32,
          borderBottom: "1px solid var(--border-default)",
          paddingBottom: 20,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <Sparkles size={18} style={{ color: "var(--chart-green)" }} />
          <h1 style={{ fontSize: 30, fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.2 }}>
            RAG Quality
          </h1>
        </div>
        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
          Faithfulness, relevance, hallucination rates, and retrieval quality across {scatter.length.toLocaleString()} evaluated traces
        </p>
        </div>
        <ExportButton targetRef={pageRef} csvData={scatter} filename="quality-report" />
      </motion.div>

      <div ref={pageRef} style={{ padding: "4px" }}>
      {error && (
        <div style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 8, padding: "12px 16px", marginBottom: 24, color: "#ef4444", fontSize: 13 }}>
          ⚠️ {error}
        </div>
      )}

      {/* KPI Row */}
      <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
        Quality Summary
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginBottom: 32 }}>
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} style={{ background: "var(--bg-primary)", border: "1px solid var(--border-default)", borderRadius: 8, padding: 20 }}>
              <div className="skeleton" style={{ height: 10, width: 80, marginBottom: 12 }} />
              <div className="skeleton" style={{ height: 28, width: 100 }} />
            </div>
          ))
        ) : summary ? (
          <>
            <StatCard
              label="Avg Faithfulness"
              value={`${(summary.avg_faithfulness * 100).toFixed(1)}%`}
              sub="grounded in retrieved docs"
              icon={<Sparkles size={14} />}
              color="var(--chart-green)"
              delay={0}
            />
            <StatCard
              label="Avg Relevance"
              value={`${(summary.avg_relevance * 100).toFixed(1)}%`}
              sub="query-answer alignment"
              icon={<TrendingUp size={14} />}
              color="var(--chart-blue)"
              delay={0.06}
            />
            <StatCard
              label="Hallucination Rate"
              value={`${(summary.hallucination_rate * 100).toFixed(1)}%`}
              sub={summary.hallucination_rate > 0.1 ? "⚠ above 10% threshold" : "within safe range"}
              icon={<AlertTriangle size={14} />}
              color={summary.hallucination_rate > 0.1 ? "var(--chart-red)" : "var(--chart-green)"}
              delay={0.12}
            />
            <StatCard
              label="Evaluations"
              value={summary.total_evaluations.toLocaleString()}
              sub="traces scored"
              icon={<BarChart2 size={14} />}
              color="var(--text-secondary)"
              delay={0.18}
            />
          </>
        ) : null}
      </div>

      {/* RAG Failure Alert */}
      {!loading && outliers.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={{
            background: "rgba(239,68,68,0.06)",
            border: "1px solid rgba(239,68,68,0.15)",
            borderRadius: 8,
            padding: "12px 16px",
            marginBottom: 24,
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 13,
            color: "var(--text-primary)",
          }}
        >
          <AlertTriangle size={15} color="#ef4444" />
          <span>
            <strong style={{ color: "#ef4444" }}>{outliers.length} RAG failure outliers</strong> detected — high retrieval similarity but low faithfulness scores. These indicate the model is not grounding answers in retrieved context.
          </span>
        </motion.div>
      )}

      {/* Main Grid: Scatter + Histogram */}
      <div style={{ display: "grid", gridTemplateColumns: "3fr 2fr", gap: 24, marginBottom: 32 }}>

        {/* Scatter Plot */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          style={{ background: "var(--bg-primary)", border: "1px solid var(--border-default)", borderRadius: 8, padding: "20px 20px 16px" }}
        >
          <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>
            Retrieval Similarity vs. Faithfulness
          </p>
          <p style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 16 }}>
            Points in the bottom-right quadrant are classic RAG failures: retrieved docs were similar but the answer wasn&apos;t grounded in them.
          </p>
          {loading ? (
            <div className="skeleton" style={{ height: 320, width: "100%" }} />
          ) : (
            <ResponsiveContainer width="100%" height={320}>
              <ScatterChart margin={{ top: 4, right: 16, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                <XAxis
                  type="number" dataKey="similarity_score" name="Similarity"
                  domain={[0, 1]} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
                  tick={{ fill: "var(--text-secondary)", fontSize: 11 }} tickLine={false} axisLine={false}
                  label={{ value: "Retrieval Similarity →", position: "insideBottom", offset: -4, style: { fill: "var(--text-secondary)", fontSize: 11 } }}
                />
                <YAxis
                  type="number" dataKey="faithfulness_score" name="Faithfulness"
                  domain={[0, 1]} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
                  tick={{ fill: "var(--text-secondary)", fontSize: 11 }} tickLine={false} axisLine={false}
                  width={48}
                  label={{ value: "Faithfulness ↑", angle: -90, position: "insideLeft", style: { fill: "var(--text-secondary)", fontSize: 11 } }}
                />
                {/* Quadrant lines */}
                <ReferenceLine x={0.5} stroke="var(--border-default)" strokeDasharray="4 4" />
                <ReferenceLine y={0.5} stroke="var(--border-default)" strokeDasharray="4 4" />
                <Tooltip content={<ScatterTooltip />} />
                <Scatter name="Success" data={successPoints} fill="#10b981" opacity={0.6} r={3} />
                <Scatter name="Error" data={errorPoints} fill="#ef4444" opacity={0.7} r={4} />
                <Scatter name="Timeout" data={timeoutPoints} fill="#f59e0b" opacity={0.7} r={4} />
                <Legend wrapperStyle={{ fontSize: 12, color: "var(--text-secondary)", paddingTop: 8 }} />
              </ScatterChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* Faithfulness Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.15 }}
          style={{ background: "var(--bg-primary)", border: "1px solid var(--border-default)", borderRadius: 8, padding: "20px 20px 16px" }}
        >
          <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>
            Faithfulness Distribution
          </p>
          <p style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 16 }}>
            Count of traces by faithfulness score bucket.
          </p>
          {loading ? (
            <div className="skeleton" style={{ height: 200, width: "100%" }} />
          ) : (
            <HallucinationBins points={scatter} />
          )}

          {/* Top/Bottom summary */}
          {!loading && scatter.length > 0 && (
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--border-default)" }}>
              <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>
                Score Extremes
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {[
                  { label: "Best trace", value: Math.max(...scatter.map((p) => p.faithfulness_score)), color: "#10b981" },
                  { label: "Worst trace", value: Math.min(...scatter.map((p) => p.faithfulness_score)), color: "#ef4444" },
                  { label: "> 80% faith.", value: scatter.filter((p) => p.faithfulness_score > 0.8).length, color: "#10b981", isCount: true },
                  { label: "< 50% faith.", value: scatter.filter((p) => p.faithfulness_score < 0.5).length, color: "#ef4444", isCount: true },
                ].map((item) => (
                  <div key={item.label} style={{ background: "var(--bg-secondary)", borderRadius: 6, padding: "10px 12px" }}>
                    <p style={{ fontSize: 10, color: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>{item.label}</p>
                    <p style={{ fontSize: 18, fontWeight: 700, color: item.color }}>
                      {item.isCount ? item.value : `${((item.value as number) * 100).toFixed(0)}%`}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Faithfulness Trend Chart - 30 days */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.2 }}
      >
        <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
          Faithfulness Trend · Last 30 Days
        </p>
        <TimeSeriesChart
          data={chartData}
          series={[{ key: "faithfulness", label: "Avg Faithfulness Score", color: "var(--chart-green)" }]}
          yFormatter={(v) => `${(v * 100).toFixed(0)}%`}
          height={220}
          showBrush
        />
      </motion.div>
      </div>
    </div>
  );
}
