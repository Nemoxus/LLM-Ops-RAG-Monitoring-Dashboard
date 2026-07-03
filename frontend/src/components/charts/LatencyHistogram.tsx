"use client";

import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from "recharts";
import type { Trace } from "@/types";

interface LatencyHistogramProps {
  traces: Trace[];
  modelFilter: string;
  height?: number;
}

const BUCKETS = [
  { max: 200, label: "<200ms" },
  { max: 500, label: "200-500ms" },
  { max: 1000, label: "500ms-1s" },
  { max: 2000, label: "1s-2s" },
  { max: 5000, label: "2s-5s" },
  { max: Infinity, label: "5s+" },
];

export function LatencyHistogram({ traces, modelFilter, height = 240 }: LatencyHistogramProps) {
  const data = useMemo(() => {
    const filtered = modelFilter ? traces.filter((t) => t.model === modelFilter) : traces;
    
    // Initialize buckets
    const counts = BUCKETS.map((b) => ({
      name: b.label,
      count: 0,
      max: b.max
    }));

    // Count traces into buckets
    filtered.forEach((trace) => {
      const lat = trace.total_latency_ms;
      for (let i = 0; i < counts.length; i++) {
        if (lat < counts[i].max) {
          counts[i].count++;
          break;
        }
      }
    });

    return counts;
  }, [traces, modelFilter]);

  if (traces.length === 0) {
    return (
      <div style={{ height, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>No data available</p>
      </div>
    );
  }

  return (
    <div style={{ height, width: "100%" }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
          <XAxis 
            dataKey="name" 
            tick={{ fontSize: 11, fill: "var(--text-secondary)", fontFamily: "monospace" }} 
            tickLine={false} 
            axisLine={false} 
            dy={8}
          />
          <YAxis 
            tick={{ fontSize: 11, fill: "var(--text-secondary)", fontFamily: "monospace" }} 
            tickLine={false} 
            axisLine={false} 
            dx={-8}
          />
          <Tooltip 
            cursor={{ fill: "var(--bg-secondary)" }}
            contentStyle={{
              backgroundColor: "var(--bg-tertiary)",
              border: "1px solid var(--border-default)",
              borderRadius: "6px",
              fontSize: "12px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
            }}
            itemStyle={{ color: "var(--text-primary)", fontWeight: 500 }}
            formatter={(value: number) => [value, "Requests"]}
          />
          <Bar dataKey="count" radius={[4, 4, 0, 0]}>
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill="var(--chart-purple)" style={{ opacity: 0.8 }} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
