"use client";

import { useMemo } from "react";
import { format, subDays, eachDayOfInterval } from "date-fns";

interface HeatmapProps {
  data: { date: string; value: number }[];
  days?: number;
  title?: string;
  valueLabel?: string;
}

function getColor(value: number, max: number): string {
  if (value === 0) return "var(--bg-tertiary)";
  const intensity = Math.min(value / max, 1);
  if (intensity < 0.25) return "#D4E8FC";
  if (intensity < 0.50) return "#A9D2F5";
  if (intensity < 0.75) return "#6BAFEF";
  return "var(--accent-blue, #2383E2)";
}

export function ActivityHeatmap({
  data,
  days = 90,
  title = "Request Activity",
  valueLabel = "requests",
}: HeatmapProps) {
  const today = new Date();
  const startDate = subDays(today, days - 1);
  const allDays = eachDayOfInterval({ start: startDate, end: today });

  const dataMap = useMemo(() => {
    const map: Record<string, number> = {};
    data.forEach((d) => { map[d.date.slice(0, 10)] = d.value; });
    return map;
  }, [data]);

  const maxVal = Math.max(...data.map((d) => d.value), 1);

  // Group by week
  const weeks: Date[][] = [];
  let week: Date[] = [];
  allDays.forEach((day) => {
    if (day.getDay() === 0 && week.length > 0) {
      weeks.push(week);
      week = [];
    }
    week.push(day);
  });
  if (week.length > 0) weeks.push(week);

  const monthLabels = useMemo(() => {
    const labels: { label: string; weekIndex: number }[] = [];
    weeks.forEach((w, i) => {
      const first = w[0];
      if (first.getDate() <= 7) {
        labels.push({ label: format(first, "MMM"), weekIndex: i });
      }
    });
    return labels;
  }, [weeks]);

  return (
    <div
      style={{
        background: "var(--bg-primary)",
        border: "1px solid var(--border-default)",
        borderRadius: 8,
        padding: "20px 20px 16px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <h3 style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>{title}</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 10, color: "var(--text-secondary)" }}>Less</span>
          {[0, 0.25, 0.5, 0.75, 1].map((i) => (
            <div
              key={i}
              style={{
                width: 11,
                height: 11,
                borderRadius: 2,
                background: getColor(i * maxVal, maxVal),
              }}
            />
          ))}
          <span style={{ fontSize: 10, color: "var(--text-secondary)" }}>More</span>
        </div>
      </div>

      <div style={{ overflowX: "auto" }}>
        <div style={{ minWidth: weeks.length * 14 }}>
          {/* Month labels */}
          <div style={{ display: "flex", marginBottom: 4, paddingLeft: 30 }}>
            {weeks.map((_, i) => {
              const label = monthLabels.find((m) => m.weekIndex === i);
              return (
                <div key={i} style={{ width: 12, marginRight: 2, flexShrink: 0 }}>
                  {label && (
                    <span style={{ fontSize: 9, color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                      {label.label}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: 0 }}>
            {/* Day labels */}
            <div style={{ display: "flex", flexDirection: "column", gap: 2, marginRight: 6 }}>
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => (
                <div key={d} style={{ height: 11, lineHeight: "11px" }}>
                  {i % 2 === 1 && (
                    <span style={{ fontSize: 9, color: "var(--text-tertiary)" }}>{d.slice(0, 3)}</span>
                  )}
                </div>
              ))}
            </div>

            {/* Grid */}
            <div style={{ display: "flex", gap: 2 }}>
              {weeks.map((week, wi) => (
                <div key={wi} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  {Array.from({ length: 7 }).map((_, di) => {
                    const day = week.find((d) => d.getDay() === di);
                    if (!day) return <div key={di} style={{ width: 11, height: 11 }} />;
                    const dateStr = format(day, "yyyy-MM-dd");
                    const val = dataMap[dateStr] ?? 0;
                    return (
                      <div
                        key={di}
                        title={`${dateStr}: ${val} ${valueLabel}`}
                        style={{
                          width: 11,
                          height: 11,
                          borderRadius: 2,
                          background: getColor(val, maxVal),
                          cursor: "default",
                          transition: "transform 120ms ease",
                          flexShrink: 0,
                        }}
                        onMouseEnter={(e) => {
                          (e.currentTarget as HTMLElement).style.transform = "scale(1.3)";
                        }}
                        onMouseLeave={(e) => {
                          (e.currentTarget as HTMLElement).style.transform = "scale(1)";
                        }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
