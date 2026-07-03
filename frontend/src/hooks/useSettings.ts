"use client";

import { useCallback, useEffect, useState } from "react";
import type { AllSettings, ModelConfig } from "@/types/settings";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// ---------------------------------------------------------------------------
// useSettings — full settings GET + per-section save helpers
// ---------------------------------------------------------------------------
export function useSettings() {
  const [data, setData] = useState<AllSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/settings`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData(await res.json());
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const saveSection = useCallback(async (
    section: "rag_pipeline" | "anomaly" | "preferences",
    value: unknown,
  ) => {
    const res = await fetch(`${API}/api/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [section]: value }),
    });
    if (!res.ok) throw new Error(`Save failed: HTTP ${res.status}`);
    await load();
  }, [load]);

  const saveApiKey = useCallback(async (provider: string, apiKey: string) => {
    const res = await fetch(`${API}/api/settings/api-key`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, api_key: apiKey }),
    });
    if (!res.ok) throw new Error(`Save key failed: HTTP ${res.status}`);
    await load();
  }, [load]);

  const testKey = useCallback(async (provider: string, apiKey?: string) => {
    const res = await fetch(`${API}/api/settings/test-key`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, api_key: apiKey }),
    });
    if (!res.ok) throw new Error(`Test failed: HTTP ${res.status}`);
    return res.json() as Promise<{ success: boolean; latency_ms: number; error?: string }>;
  }, []);

  return { data, loading, error, reload: load, saveSection, saveApiKey, testKey };
}

// ---------------------------------------------------------------------------
// useModels — model list GET + save
// ---------------------------------------------------------------------------
export function useModels() {
  const [models, setModels] = useState<ModelConfig[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/settings/models`);
      if (res.ok) setModels(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const saveModels = useCallback(async (list: ModelConfig[]) => {
    const res = await fetch(`${API}/api/settings/models`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(list),
    });
    if (!res.ok) throw new Error(`Save models failed: HTTP ${res.status}`);
    await load();
  }, [load]);

  return { models, setModels, loading, saveModels, reload: load };
}
