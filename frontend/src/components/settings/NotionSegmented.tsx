"use client";

interface SegmentOption {
  value: string;
  label: string;
  activeColor?: string;        // e.g. "var(--chart-red)"
  activeBg?: string;           // e.g. "var(--chart-red-fill)"
}

interface NotionSegmentedProps {
  options: SegmentOption[];
  value: string;
  onChange: (v: string) => void;
  small?: boolean;
}

/**
 * Inline segmented control — 1px border around the group, pill-shaped segments.
 * Selected: option's activeColor + activeBg. Unselected: transparent.
 */
export function NotionSegmented({ options, value, onChange, small = false }: NotionSegmentedProps) {
  const px = small ? "6px 10px" : "6px 14px";
  const fontSize = small ? 11 : 13;

  return (
    <div
      style={{
        display: "inline-flex",
        border: "1px solid var(--border-default)",
        borderRadius: 6,
        overflow: "hidden",
      }}
    >
      {options.map((opt, i) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            style={{
              padding: px,
              fontSize,
              fontWeight: active ? 500 : 400,
              color: active ? (opt.activeColor ?? "var(--accent-blue)") : "var(--text-secondary)",
              backgroundColor: active ? (opt.activeBg ?? "var(--accent-blue-soft)") : "transparent",
              border: "none",
              borderLeft: i > 0 ? "1px solid var(--border-default)" : "none",
              cursor: "pointer",
              transition: "background-color 150ms ease, color 150ms ease",
              letterSpacing: "0.01em",
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
