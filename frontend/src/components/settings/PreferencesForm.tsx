"use client";

import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { NotionToggle } from "./NotionToggle";
import { NotionSegmented } from "./NotionSegmented";
import type { AppPreferences } from "@/types/settings";

interface PreferencesFormProps {
  initial: AppPreferences;
  onSave: (prefs: AppPreferences) => Promise<void>;
}

const DATE_RANGE_OPTIONS = [
  { value: "24h", label: "Last 24 hours" },
  { value: "7d",  label: "Last 7 days (default)" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
];

const EXPORT_OPTIONS = [
  { value: "png", label: "PNG" },
  { value: "pdf", label: "PDF" },
  { value: "csv", label: "CSV" },
];

const selectStyle: React.CSSProperties = {
  background: "var(--bg-tertiary)",
  border: "none",
  borderRadius: 6,
  padding: "7px 10px",
  fontSize: 13,
  color: "var(--text-primary)",
  outline: "none",
  cursor: "pointer",
};

function PrefRow({
  label,
  caption,
  control,
}: {
  label: string;
  caption: string;
  control: React.ReactNode;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
        padding: "14px 0",
        borderBottom: "1px solid var(--border-subtle)",
      }}
    >
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: 14, color: "var(--text-primary)", fontWeight: 500 }}>{label}</p>
        <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 2 }}>{caption}</p>
      </div>
      {control}
    </div>
  );
}

export function PreferencesForm({ initial, onSave }: PreferencesFormProps) {
  const [prefs, setPrefs] = useState<AppPreferences>(initial);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  // Sync theme toggle with the global data-theme attribute
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    setIsDark(current === "dark");
  }, []);

  const toggleTheme = () => {
    const next = isDark ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    setIsDark(!isDark);
  };

  const set = <K extends keyof AppPreferences>(k: K, v: AppPreferences[K]) =>
    setPrefs((p) => ({ ...p, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(prefs);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PrefRow
        label="Color Theme"
        caption="Switches between light and dark mode across the dashboard."
        control={
          <button
            onClick={toggleTheme}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 12px",
              borderRadius: 6,
              border: "1px solid var(--border-default)",
              background: "transparent",
              cursor: "pointer",
              fontSize: 13,
              color: "var(--text-primary)",
            }}
          >
            {isDark ? <Moon size={14} /> : <Sun size={14} />}
            {isDark ? "Dark" : "Light"}
          </button>
        }
      />

      <PrefRow
        label="Default Date Range"
        caption="Default time window applied when you open any chart page."
        control={
          <select
            style={selectStyle}
            value={prefs.default_date_range}
            onChange={(e) => set("default_date_range", e.target.value as AppPreferences["default_date_range"])}
          >
            {DATE_RANGE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        }
      />

      <PrefRow
        label="Live Request Feed"
        caption="Show the real-time WebSocket feed on the Overview page. Disable to reduce browser CPU usage."
        control={
          <NotionToggle
            checked={prefs.live_feed_enabled}
            onChange={(v) => set("live_feed_enabled", v)}
          />
        }
      />

      <PrefRow
        label="Compact Mode"
        caption="Reduces row height and padding throughout the dashboard."
        control={
          <NotionToggle
            checked={prefs.compact_mode}
            onChange={(v) => set("compact_mode", v)}
          />
        }
      />

      <div style={{ padding: "14px 0" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <div>
            <p style={{ fontSize: 14, color: "var(--text-primary)", fontWeight: 500 }}>Export Format</p>
            <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 2 }}>
              Default format used by the Export button on chart pages.
            </p>
          </div>
          <NotionSegmented
            options={EXPORT_OPTIONS}
            value={prefs.export_format}
            onChange={(v) => set("export_format", v as AppPreferences["export_format"])}
          />
        </div>
      </div>

      {/* Save */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
        <button
          onClick={handleSave}
          disabled={saving}
          style={{
            padding: "7px 14px",
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 500,
            color: "var(--text-primary)",
            background: "transparent",
            border: "1px solid var(--border-default)",
            cursor: saving ? "not-allowed" : "pointer",
          }}
        >
          {saving ? "Saving…" : "Save Preferences"}
        </button>
        <AnimatePresence>
          {savedToast && (
            <motion.span
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              style={{ fontSize: 12, color: "#4CAF6E", fontWeight: 500 }}
            >
              Saved ✓
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
