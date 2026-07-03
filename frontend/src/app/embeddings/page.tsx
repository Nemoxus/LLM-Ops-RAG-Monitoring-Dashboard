"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { Map, RefreshCw, Info, X } from "lucide-react";
import { fetchEmbeddingProjection } from "@/lib/api";
import type { EmbeddingPoint } from "@/types";
import { motion, AnimatePresence } from "framer-motion";

// ─── Source → Category mapping ────────────────────────────────────────────────
function getCategory(source: string | undefined): string {
  if (!source) return "Other";
  if (source.startsWith("concepts/")) return "RAG Concepts";
  if (source.startsWith("models/")) return "Models";
  if (source.startsWith("architecture/")) return "Architecture";
  if (source.startsWith("frontend/")) return "Frontend";
  if (source.startsWith("quality/")) return "Quality";
  if (source.startsWith("features/")) return "Features";
  if (source.startsWith("deployment/")) return "Deployment";
  return "Other";
}

const CATEGORY_COLORS: Record<string, string> = {
  "RAG Concepts":  "#5BA8E8",
  "Models":        "#6FCB91",
  "Architecture":  "#F08D5A",
  "Frontend":      "#B79EF0",
  "Quality":       "#E8C468",
  "Features":      "#EC6B6B",
  "Deployment":    "#9B9B9B",
  "Other":         "#787774",
};

// ─── Simple Canvas-based 2D scatter ───────────────────────────────────────────
interface CanvasScatterProps {
  points: (EmbeddingPoint & { category: string })[];
  onSelect: (p: EmbeddingPoint & { category: string }) => void;
  selected: string | null;
}

function CanvasScatter({ points, onSelect, selected }: CanvasScatterProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number | null>(null);

  // Compute bounds
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const xMin = Math.min(...xs) - 0.5;
  const xMax = Math.max(...xs) + 0.5;
  const yMin = Math.min(...ys) - 0.5;
  const yMax = Math.max(...ys) + 0.5;

  const toCanvas = useCallback(
    (x: number, y: number, w: number, h: number) => ({
      cx: ((x - xMin) / (xMax - xMin)) * (w - 80) + 40,
      cy: h - ((y - yMin) / (yMax - yMin)) * (h - 80) - 40,
    }),
    [xMin, xMax, yMin, yMax]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || points.length === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { width: w, height: h } = canvas;

    // Background
    ctx.clearRect(0, 0, w, h);

    // Grid lines (subtle)
    ctx.strokeStyle = "rgba(150,150,150,0.08)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const x = 40 + (i / 5) * (w - 80);
      const y = 40 + (i / 5) * (h - 80);
      ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x, h - 40); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(w - 40, y); ctx.stroke();
    }

    // Draw points
    points.forEach((p) => {
      const { cx, cy } = toCanvas(p.x, p.y, w, h);
      const isSelected = p.id === selected;
      const r = isSelected ? 9 : 6;
      const color = CATEGORY_COLORS[p.category] ?? "#9B9B9B";

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? color : color + "CC";
      ctx.fill();

      if (isSelected) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  }, [points, selected, toCanvas]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const obs = new ResizeObserver(() => {
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
      draw();
    });
    obs.observe(container);
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    draw();
    return () => obs.disconnect();
  }, [draw]);

  useEffect(() => { draw(); }, [draw]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || points.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const w = canvas.width;
    const h = canvas.height;

    let closest: (EmbeddingPoint & { category: string }) | null = null;
    let minDist = 20;

    for (const p of points) {
      const { cx, cy } = toCanvas(p.x, p.y, w, h);
      const dist = Math.hypot(mx - cx, my - cy);
      if (dist < minDist) { minDist = dist; closest = p; }
    }
    if (closest) onSelect(closest);
  };

  return (
    <div
      ref={containerRef}
      style={{ position: "relative", width: "100%", height: "100%", cursor: "crosshair" }}
    >
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        style={{ display: "block", width: "100%", height: "100%" }}
      />
      {points.length === 0 && (
        <div style={{
          position: "absolute", inset: 0, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", gap: 8,
          color: "var(--text-tertiary)", fontSize: 13,
        }}>
          <Map size={32} style={{ opacity: 0.3 }} />
          <p>No embedding data yet.</p>
          <p style={{ fontSize: 11 }}>Wait for the UMAP projection job to complete (runs every 30 min).</p>
        </div>
      )}
    </div>
  );
}

// ─── Legend ───────────────────────────────────────────────────────────────────
function Legend({ categories }: { categories: string[] }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 16px" }}>
      {categories.map((cat) => (
        <div key={cat} style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div style={{
            width: 10, height: 10, borderRadius: "50%",
            background: CATEGORY_COLORS[cat] ?? "#9B9B9B",
          }} />
          <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>{cat}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Detail Panel ─────────────────────────────────────────────────────────────
function DetailPanel({
  point,
  onClose,
}: {
  point: (EmbeddingPoint & { category: string }) | null;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {point && (
        <motion.div
          key={point.id}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 20 }}
          transition={{ duration: 0.2 }}
          style={{
            background: "var(--bg-primary)",
            border: "1px solid var(--border-default)",
            borderRadius: 8,
            padding: "20px 20px 16px",
            position: "relative",
            flexShrink: 0,
          }}
        >
          <button
            onClick={onClose}
            style={{
              position: "absolute", top: 12, right: 12,
              background: "none", border: "none", cursor: "pointer",
              color: "var(--text-tertiary)", padding: 4, borderRadius: 4,
            }}
          >
            <X size={14} />
          </button>

          {/* Category badge */}
          <div style={{ marginBottom: 12 }}>
            <span style={{
              display: "inline-block",
              background: (CATEGORY_COLORS[point.category] ?? "#9B9B9B") + "22",
              color: CATEGORY_COLORS[point.category] ?? "#9B9B9B",
              fontSize: 11, fontWeight: 500, padding: "2px 8px",
              borderRadius: 4, letterSpacing: "0.04em",
            }}>
              {point.category}
            </span>
          </div>

          <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
            Document Chunk
          </p>

          <p style={{
            fontSize: 13, color: "var(--text-primary)", lineHeight: 1.6,
            marginBottom: 16, maxHeight: 200, overflowY: "auto",
          }}>
            {point.content_preview}
            {point.content_preview?.length >= 200 && "…"}
          </p>

          <div style={{ borderTop: "1px solid var(--border-default)", paddingTop: 12, display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>Source</span>
              <span style={{ fontSize: 11, color: "var(--text-primary)", fontFamily: "JetBrains Mono, monospace" }}>
                {point.id.slice(0, 8)}…
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>X</span>
              <span style={{ fontSize: 11, color: "var(--text-primary)", fontFamily: "JetBrains Mono, monospace" }}>
                {point.x.toFixed(4)}
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>Y</span>
              <span style={{ fontSize: 11, color: "var(--text-primary)", fontFamily: "JetBrains Mono, monospace" }}>
                {point.y.toFixed(4)}
              </span>
            </div>
            {point.similarity_score !== undefined && (
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>Similarity</span>
                <span style={{ fontSize: 11, color: "var(--chart-green)", fontWeight: 600 }}>
                  {(point.similarity_score * 100).toFixed(1)}%
                </span>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function EmbeddingsPage() {
  const [points, setPoints] = useState<(EmbeddingPoint & { category: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<(EmbeddingPoint & { category: string }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const raw = await fetchEmbeddingProjection(2);
      const enriched = raw.map((p) => ({
        ...p,
        category: getCategory(p.source),
      }));
      setPoints(enriched);
      setLastRefresh(new Date());
    } catch (e) {
      console.error(e);
      setError("Could not load embedding projection. Check the backend logs.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const categories = [...new Set(points.map((p) => p.category))].sort();

  return (
    <div style={{ padding: "36px 48px", height: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        style={{
          marginBottom: 24,
          borderBottom: "1px solid var(--border-default)",
          paddingBottom: 20,
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          flexShrink: 0,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <Map size={18} style={{ color: "var(--chart-purple)" }} />
            <h1 style={{ fontSize: 30, fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.2 }}>
              Embedding Explorer
            </h1>
          </div>
          <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            {points.length > 0
              ? `${points.length} document chunks projected to 2D via UMAP — click any point to inspect its content`
              : "UMAP 2D projection of your knowledge base. Click any dot to inspect the document chunk."}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {lastRefresh && (
            <span style={{ fontSize: 11, color: "var(--text-tertiary)" }}>
              Updated {lastRefresh.toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={load}
            disabled={loading}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "7px 14px", borderRadius: 6,
              border: "1px solid var(--border-default)",
              background: "transparent", color: "var(--text-primary)",
              fontSize: 12, fontWeight: 500, cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.6 : 1,
            }}
          >
            <RefreshCw size={13} style={{ animation: loading ? "spin 1s linear infinite" : "none" }} />
            Refresh
          </button>
        </div>
      </motion.div>

      {error && (
        <div style={{
          background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.15)",
          borderRadius: 8, padding: "12px 16px", marginBottom: 16, flexShrink: 0,
          display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: "var(--text-primary)",
        }}>
          <Info size={14} color="#ef4444" />
          {error}
        </div>
      )}

      {/* Info bar */}
      {points.length === 0 && !loading && !error && (
        <div style={{
          background: "rgba(91,168,232,0.06)", border: "1px solid rgba(91,168,232,0.2)",
          borderRadius: 8, padding: "12px 16px", marginBottom: 16, flexShrink: 0,
          display: "flex", alignItems: "flex-start", gap: 10, fontSize: 13,
        }}>
          <Info size={14} color="var(--chart-blue)" style={{ marginTop: 1, flexShrink: 0 }} />
          <div style={{ color: "var(--text-secondary)" }}>
            <strong style={{ color: "var(--text-primary)" }}>Embedding projection not ready yet.</strong>
            {" "}The UMAP background job runs every 30 minutes after startup. Make sure documents are seeded
            {" "}(<code style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 11 }}>python scripts/embed_documents.py</code>)
            {" "}then wait for the scheduler or click Refresh.
          </div>
        </div>
      )}

      {/* Legend */}
      {points.length > 0 && (
        <div style={{ marginBottom: 16, flexShrink: 0 }}>
          <Legend categories={categories} />
        </div>
      )}

      {/* Main area */}
      <div style={{ display: "flex", gap: 20, flex: 1, minHeight: 0 }}>
        {/* Canvas plot */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
          style={{
            flex: 1,
            background: "var(--bg-primary)",
            border: "1px solid var(--border-default)",
            borderRadius: 8,
            overflow: "hidden",
            minHeight: 0,
          }}
        >
          {loading ? (
            <div style={{
              height: "100%", display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center", gap: 12,
              color: "var(--text-tertiary)", fontSize: 13,
            }}>
              <div style={{ width: 32, height: 32, border: "2px solid var(--border-default)", borderTopColor: "var(--chart-purple)", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
              Loading projection…
            </div>
          ) : (
            <CanvasScatter
              points={points}
              onSelect={setSelected}
              selected={selected?.id ?? null}
            />
          )}
        </motion.div>

        {/* Detail panel — always 280px wide, slides in when point selected */}
        <div style={{ width: selected ? 280 : 0, overflow: "hidden", transition: "width 0.2s ease", flexShrink: 0 }}>
          <div style={{ width: 280 }}>
            <DetailPanel point={selected} onClose={() => setSelected(null)} />
          </div>
        </div>
      </div>

      {/* Stats bar at bottom */}
      {points.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          style={{
            marginTop: 12, flexShrink: 0,
            display: "flex", gap: 24,
          }}
        >
          {[
            { label: "Documents", value: points.length },
            { label: "Categories", value: categories.length },
            { label: "Projection", value: "UMAP 2D (cosine)" },
            { label: "Dimensions", value: "384 → 2" },
          ].map((s) => (
            <div key={s.label} style={{ display: "flex", gap: 6, alignItems: "baseline" }}>
              <span style={{ fontSize: 11, color: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{s.label}</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>{s.value}</span>
            </div>
          ))}
        </motion.div>
      )}
    </div>
  );
}
