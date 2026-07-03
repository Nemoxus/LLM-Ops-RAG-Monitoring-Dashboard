"use client";

import { useMemo } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, LabelList } from "recharts";

interface PipelineFunnelProps {
  height?: number;
}

const FUNNEL_DATA = [
  { stage: "Received", count: 12450, color: "var(--chart-blue)" },
  { stage: "Embedded", count: 12448, color: "var(--chart-purple)" },
  { stage: "Retrieved", count: 12420, color: "var(--chart-orange)" },
  { stage: "LLM Called", count: 12350, color: "var(--chart-green)" },
  { stage: "Success", count: 12300, color: "var(--chart-green)" },
];

export function PipelineFunnel({ height = 280 }: PipelineFunnelProps) {
  // Convert into drop-off percentages for display
  const max = FUNNEL_DATA[0].count;
  
  const chartData = useMemo(() => {
    return FUNNEL_DATA.map((d, i) => {
      const prev = i === 0 ? max : FUNNEL_DATA[i - 1].count;
      const dropRate = prev > 0 ? ((prev - d.count) / prev) * 100 : 0;
      return {
        ...d,
        pct: (d.count / max) * 100,
        dropRate: dropRate.toFixed(2) + "% drop",
      };
    });
  }, []);

  return (
    <div style={{ height, width: "100%" }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart 
          layout="vertical"
          data={chartData} 
          margin={{ top: 10, right: 30, left: 30, bottom: 0 }}
          barCategoryGap="20%"
        >
          <XAxis type="number" hide domain={[0, max]} />
          <YAxis 
            type="category" 
            dataKey="stage" 
            tick={{ fontSize: 12, fill: "var(--text-secondary)", fontWeight: 500 }} 
            tickLine={false} 
            axisLine={false} 
            width={80}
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
            formatter={(value: number, name: string, props: any) => [
              value.toLocaleString() + ` (${props.payload.pct.toFixed(1)}%)`,
              "Requests"
            ]}
          />
          <Bar dataKey="count" radius={4}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} style={{ opacity: 0.8 }} />
            ))}
            <LabelList 
              dataKey="dropRate" 
              position="right" 
              fill="var(--chart-red)" 
              fontSize={11} 
              formatter={(val: string) => val === "0.00% drop" ? "" : val}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
