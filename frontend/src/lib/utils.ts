import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMs(ms: number): string {
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)}s`;
  return `${ms}ms`;
}

export function formatUSD(amount: number): string {
  if (amount < 0.001) return `$${(amount * 1000).toFixed(4)}m`;
  return `$${amount.toFixed(4)}`;
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}

export function formatPercent(ratio: number): string {
  return `${(ratio * 100).toFixed(1)}%`;
}

export function relativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export const STATUS_COLORS = {
  success: "var(--chart-green)",
  error:   "var(--chart-red)",
  timeout: "var(--chart-yellow)",
} as const;

export const STATUS_BG = {
  success: "badge badge-success",
  error:   "badge badge-error",
  timeout: "badge badge-warning",
} as const;

export const SEVERITY_COLORS = {
  info:     "badge badge-info",
  warning:  "badge badge-warning",
  critical: "badge badge-error",
} as const;

export const MODEL_COLORS: Record<string, string> = {
  "gemini-2.0-flash": "var(--chart-blue)",
  "gemini-1.5-pro":   "var(--chart-purple)",
  "gpt-4o-mini":      "var(--chart-green)",
  "gpt-4o":           "var(--chart-yellow)",
  "claude-3-haiku":   "var(--chart-orange)",
  "mistral-7b-free":  "var(--chart-orange)",
};

export const CHART_COLORS = [
  "var(--chart-blue)",
  "var(--chart-purple)",
  "var(--chart-green)",
  "var(--chart-yellow)",
  "var(--chart-orange)",
  "var(--chart-red)",
  "var(--chart-gray)",
];

