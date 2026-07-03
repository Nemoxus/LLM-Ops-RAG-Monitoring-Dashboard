"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Brush,
  ReferenceArea,
} from "recharts";
import { format } from "date-fns";

interface DataSeries {
  key: string;
  label: string;
  color: string;
}

interface TimeSeriesChartProps {
  data: Record<string, unknown>[];
  series: DataSeries[];
  xKey?: string;
  yFormatter?: (v: number) => string;
  height?: number;
  showBrush?: boolean;
  title?: string;
  anomalies?: Array<{ start: string; end?: string }>;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ dataKey?: string | number; color?: string; name?: string | number; value?: number }>;
  label?: string;
  yFormatter?: (v: number) => string;
}

function CustomTooltip({ active, payload, label, yFormatter }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: "var(--bg-tertiary)",
        border: "1px solid var(--border-default)",
        borderRadius: 6,
        padding: "10px 14px",
        boxShadow: "var(--shadow-float)",
        minWidth: 160,
        fontSize: 12,
      }}
    >
      <p style={{ color: "var(--text-secondary)", marginBottom: 8, fontSize: 11 }}>
        {typeof label === "string" ? label : ""}
      </p>
      {payload.map((entry, i) => (
        <div
          key={`${entry.dataKey}-${i}`}
          style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span
              style={{ width: 8, height: 8, borderRadius: "50%", background: entry.color, flexShrink: 0 }}
            />
            <span style={{ color: "var(--text-primary)" }}>{entry.name}</span>
          </div>
          <span style={{ fontFamily: "monospace", fontWeight: 600, color: "var(--text-primary)" }}>
            {yFormatter ? yFormatter(entry.value ?? 0) : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

export function TimeSeriesChart({
  data,
  series,
  xKey = "timestamp",
  yFormatter,
  height = 280,
  showBrush = false,
  title,
  anomalies = [],
}: TimeSeriesChartProps) {
  const formatted = data.map((d) => ({
    ...d,
    _label:
      typeof d[xKey] === "string"
        ? format(new Date(d[xKey] as string), "MMM d HH:mm")
        : d[xKey],
  }));

  return (
    <div
      style={{
        background: "var(--bg-primary)",
        border: "1px solid var(--border-default)",
        borderRadius: 8,
        padding: "20px 20px 12px",
      }}
    >
      {title && (
        <h3
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: "var(--text-primary)",
            marginBottom: 20,
          }}
        >
          {title}
        </h3>
      )}
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={formatted} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={`grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.15} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" horizontal={true} vertical={false} />
          <XAxis
            dataKey="_label"
            tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={yFormatter}
            width={52}
          />
          <Tooltip
            content={<CustomTooltip yFormatter={yFormatter} />}
            cursor={{ stroke: "var(--border-default)", strokeWidth: 1 }}
          />
          <Legend
            wrapperStyle={{
              fontSize: 12,
              color: "var(--text-secondary)",
              paddingTop: 12,
            }}
          />
          {anomalies.map((a, i) => (
            <ReferenceArea
              key={i}
              x1={format(new Date(a.start), "MMM d HH:mm")}
              x2={a.end ? format(new Date(a.end), "MMM d HH:mm") : undefined}
              fill="var(--chart-red)"
              fillOpacity={0.08}
              strokeOpacity={0}
            />
          ))}
          {series.map((s) => (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={s.color}
              strokeWidth={2}
              fill={`url(#grad-${s.key})`}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0 }}
            />
          ))}
          {showBrush && (
            <Brush
              dataKey="_label"
              height={20}
              stroke="var(--border-default)"
              fill="var(--bg-secondary)"
              travellerWidth={5}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
