"use client";

import { useState } from "react";
import { Reorder } from "framer-motion";
import { GripVertical } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { NotionToggle } from "./NotionToggle";
import type { ModelConfig } from "@/types/settings";

const PROVIDER_COLORS: Record<string, string> = {
  gemini:     "#2383E2",
  openrouter: "#7C3AED",
};

interface ModelReorderListProps {
  initial: ModelConfig[];
  onSave: (list: ModelConfig[]) => Promise<void>;
}

export function ModelReorderList({ initial, onSave }: ModelReorderListProps) {
  const [models, setModels] = useState<ModelConfig[]>(initial);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = models.map((m, i) => ({ ...m, order: i }));
      await onSave(updated);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const toggleEnabled = (id: string) => {
    setModels((prev) => prev.map((m) => m.id === id ? { ...m, enabled: !m.enabled } : m));
  };

  return (
    <div>
      <Reorder.Group
        axis="y"
        values={models}
        onReorder={setModels}
        style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column" }}
      >
        {models.map((model, idx) => (
          <Reorder.Item
            key={model.id}
            value={model}
            style={{ cursor: "grab" }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "11px 0",
                borderBottom: idx < models.length - 1 ? "1px solid var(--border-subtle)" : "none",
              }}
            >
              {/* Drag handle */}
              <GripVertical
                size={16}
                style={{ color: "var(--text-tertiary)", flexShrink: 0, cursor: "grab" }}
              />

              {/* Provider dot */}
              <div style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                backgroundColor: PROVIDER_COLORS[model.provider] ?? "var(--text-tertiary)",
                flexShrink: 0,
              }} />

              {/* Name + model string */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 14, color: "var(--text-primary)", fontWeight: 500 }}>
                    {model.name}
                  </span>
                  <span style={{
                    fontSize: 10,
                    fontWeight: 500,
                    padding: "1px 7px",
                    borderRadius: 999,
                    background: "var(--bg-tertiary)",
                    color: "var(--text-secondary)",
                    textTransform: "capitalize",
                  }}>
                    {model.provider}
                  </span>
                </div>
                <span style={{
                  fontSize: 11,
                  color: "var(--text-tertiary)",
                  fontFamily: "monospace",
                  display: "block",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}>
                  {model.model_string}
                </span>
              </div>

              {/* Toggle */}
              <NotionToggle
                checked={model.enabled}
                onChange={() => toggleEnabled(model.id)}
              />
            </div>
          </Reorder.Item>
        ))}
      </Reorder.Group>

      {/* Save */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 16 }}>
        <button
          onClick={handleSave}
          disabled={saving}
          style={{
            padding: "7px 14px",
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 500,
            color: "#fff",
            background: "var(--accent-blue)",
            border: "none",
            cursor: saving ? "not-allowed" : "pointer",
          }}
        >
          {saving ? "Saving…" : "Save Order & Visibility"}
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
