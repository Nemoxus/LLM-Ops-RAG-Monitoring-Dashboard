"use client";

import { motion } from "framer-motion";

interface NotionToggleProps {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label?: string;
}

/**
 * 36×20px Notion-style pill toggle.
 * Track: --bg-tertiary (off) | --accent-blue at 70% (on)
 * Thumb: white circle, spring animation
 */
export function NotionToggle({ checked, onChange, disabled = false, label }: NotionToggleProps) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      style={{
        width: 36,
        height: 20,
        borderRadius: 999,
        backgroundColor: checked ? "rgba(75, 159, 230, 0.7)" : "var(--bg-tertiary)",
        border: "1px solid var(--border-default)",
        padding: 2,
        cursor: disabled ? "not-allowed" : "pointer",
        display: "inline-flex",
        alignItems: "center",
        flexShrink: 0,
        transition: "background-color 180ms ease, border-color 180ms ease",
        position: "relative",
      }}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 500, damping: 35 }}
        style={{
          width: 14,
          height: 14,
          borderRadius: "50%",
          backgroundColor: "var(--bg-primary)",
          border: "1px solid var(--border-default)",
          display: "block",
          position: "absolute",
          left: checked ? "calc(100% - 17px)" : 2,
          top: 2,
        }}
      />
    </button>
  );
}
