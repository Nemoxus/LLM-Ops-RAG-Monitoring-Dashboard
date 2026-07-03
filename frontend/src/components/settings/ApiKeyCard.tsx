"use client";

import { useState, useRef } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import type { ApiKeyStatus } from "@/types/settings";

interface ApiKeyCardProps {
  info: ApiKeyStatus;
  onSave: (apiKey: string) => Promise<void>;
  onTest: (apiKey?: string) => Promise<{ success: boolean; latency_ms: number; error?: string }>;
}

const PROVIDER_META: Record<string, { label: string; initial: string; color: string; hint: string }> = {
  gemini: {
    label: "Google Gemini",
    initial: "G",
    color: "#2383E2",
    hint: "Google AI Studio — gemini-2.0-flash. Keys are stored encrypted server-side and never returned in plaintext.",
  },
  openrouter: {
    label: "OpenRouter",
    initial: "O",
    color: "#7C3AED",
    hint: "Supports Llama 3.3, Qwen, Gemma 4 (free tier). Keys are stored encrypted server-side and never returned in plaintext.",
  },
};

type TestState = "idle" | "loading" | "success" | "error";

const BADGE_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  connected: { bg: "rgba(76,175,110,0.15)", color: "#4CAF6E", label: "Connected" },
  not_set:   { bg: "rgba(155,155,155,0.15)", color: "var(--text-tertiary)", label: "Not Set" },
  error:     { bg: "rgba(224,62,62,0.12)", color: "#E03E3E", label: "Error" },
};

export function ApiKeyCard({ info, onSave, onTest }: ApiKeyCardProps) {
  const meta = PROVIDER_META[info.provider] ?? PROVIDER_META.gemini;
  const badgeStyle = BADGE_STYLES[info.status] ?? BADGE_STYLES.not_set;

  const placeholder = info.masked_hint ?? "Paste your API key…";
  const [value, setValue] = useState("");
  const [isDirty, setIsDirty] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testState, setTestState] = useState<TestState>("idle");
  const [testLatency, setTestLatency] = useState(0);
  const [testError, setTestError] = useState("");
  const [savedToast, setSavedToast] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(info.status);
  const testTimerRef = useRef<NodeJS.Timeout | null>(null);

  const handleFocus = () => {
    if (!isDirty) {
      setValue("");
      setIsDirty(false);
    }
  };

  const handleChange = (v: string) => {
    setValue(v);
    setIsDirty(true);
  };

  const handleSave = async () => {
    if (!isDirty || !value.trim()) return;
    setSaving(true);
    try {
      await onSave(value.trim());
      setSavedToast(true);
      setIsDirty(false);
      setValue("");
      setTimeout(() => setSavedToast(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    if (testState === "loading") return;
    if (testTimerRef.current) clearTimeout(testTimerRef.current);
    setTestState("loading");
    try {
      const result = await onTest(isDirty && value.trim() ? value.trim() : undefined);
      setTestLatency(result.latency_ms);
      if (result.success) {
        setTestState("success");
        setCurrentStatus("connected");
      } else {
        setTestState("error");
        setTestError(result.error ?? "Unknown error");
        setCurrentStatus("error");
      }
    } catch (e) {
      setTestState("error");
      setTestError(String(e));
    }
    testTimerRef.current = setTimeout(() => setTestState("idle"), 3000);
  };

  const displayBadge = BADGE_STYLES[currentStatus] ?? BADGE_STYLES.not_set;

  return (
    <div
      style={{
        background: "var(--bg-primary)",
        border: "1px solid var(--border-default)",
        borderRadius: 8,
        padding: "20px 24px",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 32,
            height: 32,
            borderRadius: "50%",
            backgroundColor: meta.color,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fff",
            fontWeight: 700,
            fontSize: 14,
            flexShrink: 0,
          }}>
            {meta.initial}
          </div>
          <span style={{ fontSize: 15, fontWeight: 600, color: "var(--text-primary)" }}>{meta.label}</span>
        </div>
        <span style={{
          fontSize: 11,
          fontWeight: 500,
          padding: "2px 9px",
          borderRadius: 999,
          backgroundColor: displayBadge.bg,
          color: displayBadge.color,
        }}>
          {displayBadge.label}
        </span>
      </div>

      {/* Key input */}
      <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 6 }}>API Key</p>
      <div style={{ position: "relative", marginBottom: 12 }}>
        <input
          type={revealed ? "text" : "password"}
          value={isDirty ? value : ""}
          placeholder={placeholder}
          onFocus={handleFocus}
          onChange={(e) => handleChange(e.target.value)}
          style={{
            width: "100%",
            background: "var(--bg-tertiary)",
            border: "none",
            borderRadius: 6,
            padding: "8px 40px 8px 12px",
            fontSize: 14,
            color: "var(--text-primary)",
            outline: "none",
            boxSizing: "border-box",
            fontFamily: "monospace",
          }}
        />
        <button
          onClick={() => setRevealed((r) => !r)}
          style={{
            position: "absolute",
            right: 10,
            top: "50%",
            transform: "translateY(-50%)",
            background: "none",
            border: "none",
            cursor: "pointer",
            color: "var(--text-tertiary)",
            display: "flex",
          }}
        >
          {revealed ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>

      {/* Buttons */}
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <button
          onClick={handleSave}
          disabled={!isDirty || !value.trim() || saving}
          style={{
            padding: "7px 14px",
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 500,
            color: "#fff",
            background: "var(--accent-blue)",
            border: "none",
            cursor: !isDirty || !value.trim() || saving ? "not-allowed" : "pointer",
            opacity: !isDirty || !value.trim() ? 0.5 : 1,
            transition: "opacity 150ms ease",
          }}
        >
          {saving ? "Saving…" : "Save"}
        </button>

        <button
          onClick={handleTest}
          disabled={testState === "loading"}
          style={{
            padding: "7px 14px",
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 500,
            color: testState === "success" ? "#4CAF6E" : testState === "error" ? "#E03E3E" : "var(--text-primary)",
            background: "transparent",
            border: "1px solid var(--border-default)",
            cursor: testState === "loading" ? "not-allowed" : "pointer",
            display: "flex",
            alignItems: "center",
            gap: 6,
            transition: "color 150ms ease",
          }}
        >
          {testState === "loading" && <Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} />}
          {testState === "idle" && "Test Connection"}
          {testState === "loading" && "Testing…"}
          {testState === "success" && `✓ Connected · ${testLatency}ms`}
          {testState === "error" && "✗ Failed"}
        </button>

        <AnimatePresence>
          {savedToast && (
            <motion.span
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              style={{ fontSize: 12, color: "#4CAF6E", fontWeight: 500 }}
            >
              Saved ✓
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {testState === "error" && testError && (
        <p style={{ fontSize: 11, color: "#E03E3E", marginTop: 8 }}>{testError}</p>
      )}

      <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 12 }}>{meta.hint}</p>
    </div>
  );
}
