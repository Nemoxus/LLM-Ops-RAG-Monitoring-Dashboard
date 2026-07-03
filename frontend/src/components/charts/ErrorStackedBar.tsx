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
  Legend
} from "recharts";
import type { ErrorBreakdownPoint } from "@/types";

interface ErrorStackedBarProps {
  data: ErrorBreakdownPoint[];
  height?: number;
}

export function ErrorStackedBar({ data, height = 280 }: ErrorStackedBarProps) {
  const chartData = useMemo(() => {
    return data.map((d) => ({
      date: d.date.split("-").slice(1).join("/"), // MM/DD
      success: d.success,
      error: d.error,
      timeout: d.timeout,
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
        <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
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
            itemStyle={{ fontWeight: 500 }}
            labelStyle={{ color: "var(--text-secondary)", marginBottom: 4 }}
          />
          <Legend 
            wrapperStyle={{ fontSize: 12, paddingTop: 10 }}
            iconType="circle"
          />
          <Bar dataKey="success" stackId="a" fill="var(--chart-green)" opacity={0.6} />
          <Bar dataKey="error" stackId="a" fill="var(--chart-red)" />
          <Bar dataKey="timeout" stackId="a" fill="var(--chart-yellow)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
