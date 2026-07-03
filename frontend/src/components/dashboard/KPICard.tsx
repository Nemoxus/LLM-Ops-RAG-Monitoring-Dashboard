"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area } from "recharts";

interface KPICardProps {
  title: string;
  value: number;
  formatter?: (n: number) => string;
  trend?: number;
  trendInverse?: boolean;
  sparklineData?: number[];
  subtitle?: string;
  accentColor?: string;
  icon?: React.ReactNode;
  delay?: number;
}

function AnimatedNumber({
  target,
  formatter,
  duration = 1200,
}: {
  target: number;
  formatter: (n: number) => string;
  duration?: number;
}) {
  const [display, setDisplay] = useState("0");
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    startRef.current = null;
    const animate = (timestamp: number) => {
      if (startRef.current === null) startRef.current = timestamp;
      const elapsed = timestamp - startRef.current;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(formatter(target * eased));
      if (progress < 1) requestAnimationFrame(animate);
    };
    const id = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(id);
  }, [target, formatter, duration]);

  return <span>{display}</span>;
}

export function KPICard({
  title,
  value,
  formatter = (n) => n.toFixed(0),
  trend,
  trendInverse = false,
  sparklineData = [],
  subtitle,
  accentColor = "var(--accent-blue)",
  icon,
  delay = 0,
}: KPICardProps) {
  const trendPositive =
    trend !== undefined
      ? trendInverse
        ? trend < 0
        : trend > 0
      : null;

  const sparkData = sparklineData.map((v, i) => ({ v, i }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay, ease: "easeOut" }}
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
      {/* Header row */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {icon && (
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                backgroundColor: "var(--bg-tertiary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: accentColor,
                flexShrink: 0,
              }}
            >
              {icon}
            </div>
          )}
          <p
            style={{
              fontSize: 11,
              fontWeight: 500,
              color: "var(--text-secondary)",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
            }}
          >
            {title}
          </p>
        </div>

        {trend !== undefined && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 3,
              fontSize: 11,
              fontWeight: 600,
              padding: "2px 8px",
              borderRadius: 100,
              backgroundColor:
                trendPositive === true
                  ? "var(--chart-green-fill)"
                  : trendPositive === false
                  ? "var(--chart-red-fill)"
                  : "var(--bg-tertiary)",
              color:
                trendPositive === true
                  ? "var(--chart-green)"
                  : trendPositive === false
                  ? "var(--chart-red)"
                  : "var(--text-secondary)",
            }}
          >
            {trendPositive === true ? (
              <TrendingUp size={10} />
            ) : trendPositive === false ? (
              <TrendingDown size={10} />
            ) : (
              <Minus size={10} />
            )}
            {Math.abs(trend).toFixed(1)}%
          </div>
        )}
      </div>

      {/* Value + Sparkline */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
        <div>
          <p
            style={{
              fontSize: 32,
              fontWeight: 700,
              color: "var(--text-primary)",
              lineHeight: 1.1,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <AnimatedNumber target={value} formatter={formatter} />
          </p>
          {subtitle && (
            <p style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>
              {subtitle}
            </p>
          )}
        </div>

        {sparkData.length > 0 && (
          <div style={{ width: 80, height: 40, opacity: 0.85 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparkData} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id={`spark-${title}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={accentColor} stopOpacity={0.18} />
                    <stop offset="100%" stopColor={accentColor} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="v"
                  stroke={accentColor}
                  strokeWidth={1.5}
                  fill={`url(#spark-${title})`}
                  dot={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </motion.div>
  );
}
