"use client";

import { useState } from "react";

const MODELS = [
  { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash", costPer1k: 0.0002 },
  { id: "gemini-1.5-pro", name: "Gemini 1.5 Pro", costPer1k: 0.0014 },
  { id: "gpt-4o-mini", name: "GPT-4o Mini", costPer1k: 0.0002 },
  { id: "gpt-4o", name: "GPT-4o", costPer1k: 0.0025 },
  { id: "mistral-7b-free", name: "Mistral 7B Free", costPer1k: 0 },
];

interface CostSimulatorProps {
  currentTotalCost: number;
  currentTotalTokens: number;
}

export function CostSimulator({ currentTotalCost, currentTotalTokens }: CostSimulatorProps) {
  const [targetModel, setTargetModel] = useState(MODELS[0].id);
  const [migrationPercent, setMigrationPercent] = useState(50);

  const selectedModelInfo = MODELS.find(m => m.id === targetModel)!;
  
  // Calculate projected cost if `migrationPercent` of tokens move to `targetModel`
  const remainingPercent = 100 - migrationPercent;
  const currentTokensInThousands = currentTotalTokens / 1000;
  
  // Assume average current cost per 1k is derived from totals
  const avgCurrentCostPer1k = currentTotalTokens > 0 ? currentTotalCost / currentTokensInThousands : 0;
  
  const projectedRemainingCost = (currentTokensInThousands * (remainingPercent / 100)) * avgCurrentCostPer1k;
  const projectedMigratedCost = (currentTokensInThousands * (migrationPercent / 100)) * selectedModelInfo.costPer1k;
  
  const totalProjectedCost = projectedRemainingCost + projectedMigratedCost;
  const diff = totalProjectedCost - currentTotalCost;
  const diffPct = currentTotalCost > 0 ? (diff / currentTotalCost) * 100 : 0;

  return (
    <div style={{ background: "var(--bg-secondary)", borderRadius: 8, padding: 20 }}>
      <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 16 }}>
        See how your budget changes if you route a percentage of current traffic to a different model.
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div>
          <label style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 8 }}>
            Target Model
          </label>
          <select 
            value={targetModel}
            onChange={(e) => setTargetModel(e.target.value)}
            className="notion-input"
            style={{ width: "100%", padding: "8px 12px", fontSize: 13 }}
          >
            {MODELS.map(m => (
              <option key={m.id} value={m.id}>{m.name} (${m.costPer1k}/1K tkn)</option>
            ))}
          </select>
        </div>

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <label style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
              Traffic to Migrate
            </label>
            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-primary)" }}>{migrationPercent}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={migrationPercent}
            onChange={(e) => setMigrationPercent(Number(e.target.value))}
            style={{ width: "100%", accentColor: "var(--chart-blue)", cursor: "pointer" }}
          />
        </div>

        <div style={{ marginTop: 8, padding: "12px 16px", background: "var(--bg-primary)", borderRadius: 6, border: "1px solid var(--border-default)" }}>
          <p style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Projected Cost (same volume)</p>
          <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: "var(--text-primary)" }}>
              ${totalProjectedCost.toFixed(2)}
            </span>
            <span 
              style={{ 
                fontSize: 13, 
                fontWeight: 600, 
                color: diff > 0 ? "var(--chart-red)" : (diff < 0 ? "var(--chart-green)" : "var(--text-secondary)") 
              }}
            >
              {diff > 0 ? "+" : ""}{diffPct.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
