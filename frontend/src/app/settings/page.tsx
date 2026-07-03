"use client";

import { Settings } from "lucide-react";
import { useSettings, useModels } from "@/hooks/useSettings";
import { SettingsSectionNav } from "@/components/settings/SettingsSectionNav";
import { ApiKeyCard } from "@/components/settings/ApiKeyCard";
import { ModelReorderList } from "@/components/settings/ModelReorderList";
import { RagPipelineForm } from "@/components/settings/RagPipelineForm";
import { AnomalyThresholdTable } from "@/components/settings/AnomalyThresholdTable";
import { PreferencesForm } from "@/components/settings/PreferencesForm";

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <p style={{
      fontSize: 11,
      fontWeight: 500,
      color: "var(--text-secondary)",
      textTransform: "uppercase",
      letterSpacing: "0.06em",
      marginBottom: 14,
    }}>
      {children}
    </p>
  );
}

function SectionCard({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div
      id={id}
      style={{
        background: "var(--bg-primary)",
        border: "1px solid var(--border-default)",
        borderRadius: 8,
        padding: "20px 24px",
        scrollMarginTop: 32,
      }}
    >
      {children}
    </div>
  );
}

export default function SettingsPage() {
  const { data, loading, saveSection, saveApiKey, testKey } = useSettings();
  const { models, setModels, loading: modelsLoading, saveModels } = useModels();

  if (loading || modelsLoading) {
    return (
      <div style={{ padding: "48px", color: "var(--text-secondary)", fontSize: 14 }}>
        Loading settings…
      </div>
    );
  }

  if (!data) {
    return (
      <div style={{ padding: "48px", color: "var(--chart-red)", fontSize: 14 }}>
        Failed to load settings. Check that the backend is running.
      </div>
    );
  }

  return (
    <div style={{ padding: "36px 48px", minHeight: "100vh" }}>
      {/* Page header */}
      <div style={{ marginBottom: 32, borderBottom: "1px solid var(--border-default)", paddingBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <Settings size={18} style={{ color: "var(--text-secondary)" }} />
          <h1 style={{ fontSize: 24, fontWeight: 600, color: "var(--text-primary)", lineHeight: 1.2 }}>
            Settings
          </h1>
        </div>
        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
          Configure API keys, models, pipeline parameters, and alert thresholds
        </p>
      </div>

      {/* Two-column layout */}
      <div style={{ display: "flex", gap: 40, alignItems: "flex-start" }}>

        {/* Left — sticky nav */}
        <div style={{ width: 200, flexShrink: 0 }}>
          <SettingsSectionNav />
        </div>

        {/* Right — sections */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 24, minWidth: 0 }}>

          {/* ── Section 1: API Keys ── */}
          <div id="api-keys" style={{ scrollMarginTop: 32 }}>
            <SectionHeading>API Keys</SectionHeading>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {data.api_keys.map((keyInfo) => (
                <ApiKeyCard
                  key={keyInfo.provider}
                  info={keyInfo}
                  onSave={(apiKey) => saveApiKey(keyInfo.provider, apiKey)}
                  onTest={(apiKey) => testKey(keyInfo.provider, apiKey)}
                />
              ))}
            </div>
          </div>

          {/* ── Section 2: Model Configuration ── */}
          <SectionCard id="models">
            <SectionHeading>Model Configuration</SectionHeading>
            <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 16 }}>
              Drag rows to reorder. Toggle to show or hide a model in the Live Demo panel.
            </p>
            {models.length > 0 ? (
              <ModelReorderList
                initial={models}
                onSave={saveModels}
              />
            ) : (
              <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>No models configured.</p>
            )}
          </SectionCard>

          {/* ── Section 3: RAG Pipeline ── */}
          <SectionCard id="rag-pipeline">
            <SectionHeading>RAG Pipeline</SectionHeading>
            <RagPipelineForm
              initial={data.rag_pipeline}
              onSave={(cfg) => saveSection("rag_pipeline", cfg)}
            />
          </SectionCard>

          {/* ── Section 4: Anomaly Detection ── */}
          <SectionCard id="anomaly">
            <SectionHeading>Anomaly Detection</SectionHeading>
            <AnomalyThresholdTable
              initial={data.anomaly}
              onSave={(cfg) => saveSection("anomaly", cfg)}
            />
          </SectionCard>

          {/* ── Section 5: Preferences ── */}
          <SectionCard id="preferences">
            <SectionHeading>Preferences</SectionHeading>
            <PreferencesForm
              initial={data.preferences}
              onSave={(prefs) => saveSection("preferences", prefs)}
            />
          </SectionCard>

        </div>
      </div>
    </div>
  );
}
