"use client";

import { useMemo } from "react";
import { Treemap, ResponsiveContainer, Tooltip } from "recharts";
import type { CostBreakdownItem } from "@/types";

const MODEL_COLORS: Record<string, string> = {
  "gemini-2.0-flash": "var(--chart-blue)",
  "gemini-1.5-pro":   "var(--chart-purple)",
  "gpt-4o-mini":      "var(--chart-green)",
  "gpt-4o":           "var(--chart-yellow)",
  "mistral-7b-free":  "var(--chart-orange)",
};

interface CostTreemapProps {
  data: CostBreakdownItem[];
  height?: number;
}

function CustomizedContent(props: any) {
  const { root, depth, x, y, width, height, index, name, total_cost, model } = props;
  
  if (width < 30 || height < 30) return null;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        style={{
          fill: MODEL_COLORS[model] ?? "var(--chart-gray)",
          stroke: "var(--bg-primary)",
          strokeWidth: 2,
        }}
      />
      {width > 60 && height > 40 && (
        <>
          <text
            x={x + 8}
            y={y + 16}
            fill="#ffffff"
            fontSize={12}
            fontWeight={600}
            stroke="none"
          >
            {name ? name.split("-").slice(0, 2).join("-") : ""}
          </text>
          <text
            x={x + 8}
            y={y + 32}
            fill="rgba(255,255,255,0.8)"
            fontSize={11}
            stroke="none"
          >
            ${total_cost != null ? Number(total_cost).toFixed(4) : "0.0000"}
          </text>
        </>
      )}
    </g>
  );
}

export function CostTreemap({ data, height = 300 }: CostTreemapProps) {
  const treemapData = useMemo(() => {
    return data.map((d) => ({
      name: d.model,
      model: d.model,
      endpoint: d.endpoint,
      total_cost: d.total_cost,
      size: d.total_cost > 0 ? d.total_cost : 0.001 // minimum size so free models show up
    }));
  }, [data]);

  if (treemapData.length === 0) {
    return (
      <div style={{ height, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>No data available</p>
      </div>
    );
  }

  return (
    <div style={{ height, width: "100%" }}>
      <ResponsiveContainer width="100%" height="100%">
        <Treemap
          data={treemapData}
          dataKey="size"
          aspectRatio={4 / 3}
          stroke="var(--bg-primary)"
          content={<CustomizedContent />}
        >
          <Tooltip 
            contentStyle={{
              backgroundColor: "var(--bg-tertiary)",
              border: "1px solid var(--border-default)",
              borderRadius: "6px",
              fontSize: "12px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
            }}
            itemStyle={{ color: "var(--text-primary)", fontWeight: 500 }}
            formatter={(value: number, name: string, props: any) => [
              `$${props.payload.total_cost.toFixed(4)}`, 
              `${props.payload.endpoint} (${props.payload.model})`
            ]}
          />
        </Treemap>
      </ResponsiveContainer>
    </div>
  );
}
