"use client";

import { useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";
import { formatUSD } from "@/lib/utils";
import type { CostByModelPoint } from "@/types";

const MODEL_COLORS: Record<string, string> = {
  "gemini-2.0-flash": "var(--chart-blue)",
  "gemini-1.5-pro":   "var(--chart-purple)",
  "gpt-4o-mini":      "var(--chart-green)",
  "gpt-4o":           "var(--chart-yellow)",
  "mistral-7b-free":  "var(--chart-orange)",
};

interface StackedAreaChartProps {
  data: CostByModelPoint[];
  models: string[];
  height?: number;
}

export function StackedAreaChart({ data, models, height = 280 }: StackedAreaChartProps) {
  const chartData = useMemo(() => {
    return data.map((d) => ({
      date: d.date.split("-").slice(1).join("/"), // MM/DD
      ...d.costs
    }));
  }, [data]);

  if (chartData.length === 0) {
    return (
      <div style={{ height, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>No data available</p>
      </div>
    );
  }

  return (
    <div style={{ height, width: "100%" }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            {models.map(m => (
              <linearGradient key={m} id={`color_${m}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={MODEL_COLORS[m] ?? "var(--chart-gray)"} stopOpacity={0.8} />
                <stop offset="95%" stopColor={MODEL_COLORS[m] ?? "var(--chart-gray)"} stopOpacity={0.1} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
          <XAxis 
            dataKey="date" 
            tick={{ fontSize: 11, fill: "var(--text-secondary)", fontFamily: "monospace" }} 
            tickLine={false} 
            axisLine={false} 
            dy={8}
            minTickGap={20}
          />
          <YAxis 
            tick={{ fontSize: 11, fill: "var(--text-secondary)", fontFamily: "monospace" }} 
            tickLine={false} 
            axisLine={false} 
            dx={-8}
            tickFormatter={(val) => `$${val}`}
          />
          <Tooltip 
            cursor={{ stroke: "var(--border-default)", strokeWidth: 1, strokeDasharray: "4 4" }}
            contentStyle={{
              backgroundColor: "var(--bg-tertiary)",
              border: "1px solid var(--border-default)",
              borderRadius: "6px",
              fontSize: "12px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
            }}
            itemStyle={{ fontWeight: 500 }}
            labelStyle={{ color: "var(--text-secondary)", marginBottom: 4 }}
            formatter={(value: number) => formatUSD(value)}
          />
          <Legend 
            wrapperStyle={{ fontSize: 12, paddingTop: 10 }}
            iconType="circle"
          />
          {models.map((m) => (
            <Area
              key={m}
              type="monotone"
              dataKey={m}
              stackId="1"
              stroke={MODEL_COLORS[m] ?? "var(--chart-gray)"}
              fill={`url(#color_${m})`}
              strokeWidth={2}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
