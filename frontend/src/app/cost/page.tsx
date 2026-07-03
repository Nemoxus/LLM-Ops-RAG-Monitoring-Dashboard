"use client";

import { useEffect, useState, useRef } from "react";
import { DollarSign } from "lucide-react";
import { StackedAreaChart } from "@/components/charts/StackedAreaChart";
import { CostTreemap } from "@/components/charts/CostTreemap";
import { CostSimulator } from "@/components/cost/CostSimulator";
import { fetchCostBreakdown, fetchCostByModel } from "@/lib/api";
import type { CostBreakdownResponse, CostByModelResponse } from "@/types";
import { ExportButton } from "@/components/ExportButton";

const MODEL_COLORS: Record<string, string> = {
  "gemini-2.0-flash": "var(--chart-blue)",
  "gemini-1.5-pro":   "var(--chart-purple)",
  "gpt-4o-mini":      "var(--chart-green)",
  "gpt-4o":           "var(--chart-yellow)",
  "mistral-7b-free":  "var(--chart-orange)",
};

export default function CostPage() {
  const [breakdown, setBreakdown] = useState<CostBreakdownResponse | null>(null);
  const [costByModel, setCostByModel] = useState<CostByModelResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [bd, cbm] = await Promise.all([
          fetchCostBreakdown(24),
          fetchCostByModel(30),
        ]);
        setBreakdown(bd);
        setCostByModel(cbm);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const totalCost24h = breakdown?.total ?? 0;
  const totalTokensEstimates = (breakdown?.items ?? []).reduce((acc, item) => acc + (item.request_count * 150), 0); // Rough estimate for simulator

  return (
    <div style={{ padding: "36px 48px", minHeight: "100vh" }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          marginBottom: 32,
          borderBottom: "1px solid var(--border-default)",
          paddingBottom: 20,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <DollarSign size={18} style={{ color: "var(--chart-yellow)" }} />
            <h1 style={{ fontSize: 30, fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.2 }}>
              Cost & Token Analytics
            </h1>
          </div>
          <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            Track API spend across models, endpoints, and time windows
          </p>
        </div>
        <ExportButton targetRef={pageRef} csvData={breakdown?.items ?? []} filename="cost-report" />
      </div>

      <div ref={pageRef} style={{ padding: "4px" }}>
      {/* Summary stats */}
      <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
        Cost Summary · Last 24h
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginBottom: 32 }}>
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} style={{ background: "var(--bg-primary)", border: "1px solid var(--border-default)", borderRadius: 8, padding: 20 }}>
              <div className="skeleton" style={{ height: 10, width: 80, marginBottom: 12 }} />
              <div className="skeleton" style={{ height: 28, width: 100 }} />
            </div>
          ))
        ) : (
          <>
            <div style={{ background: "var(--bg-primary)", border: "1px solid var(--border-default)", borderRadius: 8, padding: "20px 20px 16px" }}>
              <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>
                Total Spend
              </p>
              <p style={{ fontSize: 30, fontWeight: 700, color: "var(--text-primary)" }}>
                ${totalCost24h.toFixed(3)}
              </p>
              <p style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>last 24 hours</p>
            </div>
            
            {/* Top 3 models by cost */}
            {(breakdown?.items ?? [])
              .reduce((acc, curr) => {
                const existing = acc.find(x => x.model === curr.model);
                if (existing) { existing.total_cost += curr.total_cost; existing.request_count += curr.request_count; }
                else { acc.push({ ...curr }); }
                return acc;
              }, [] as typeof breakdown.items)
              .sort((a, b) => b.total_cost - a.total_cost)
              .slice(0, 4)
              .map((item, i) => (
                <div key={i} style={{ background: "var(--bg-primary)", border: "1px solid var(--border-default)", borderRadius: 8, padding: "20px 20px 16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: MODEL_COLORS[item.model] ?? "var(--chart-gray)" }} />
                    <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                      {item.model.split("-").slice(0, 2).join("-")}
                    </p>
                  </div>
                  <p style={{ fontSize: 28, fontWeight: 700, color: "var(--text-primary)" }}>
                    ${(item.total_cost ?? 0).toFixed(3)}
                  </p>
                  <p style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>
                    {(item.request_count ?? 0).toLocaleString()} requests
                  </p>
                </div>
            ))}
          </>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginBottom: 32 }}>
        {/* Cost over time chart */}
        <div>
          <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
            Cost Trend by Model · Last 30 Days
          </p>
          <div style={{ background: "var(--bg-primary)", border: "1px solid var(--border-default)", borderRadius: 8, padding: 20 }}>
             {loading ? (
               <div className="skeleton" style={{ height: 280, width: "100%" }} />
             ) : (
               <StackedAreaChart 
                 data={costByModel?.data ?? []} 
                 models={costByModel?.models ?? []}
                 height={280} 
               />
             )}
          </div>
        </div>

        {/* Cost Treemap */}
        <div>
          <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
            Cost by Endpoint
          </p>
          <div style={{ background: "var(--bg-primary)", border: "1px solid var(--border-default)", borderRadius: 8, padding: 20 }}>
            {loading ? (
               <div className="skeleton" style={{ height: 280, width: "100%" }} />
             ) : (
               <CostTreemap data={breakdown?.items ?? []} height={280} />
             )}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 400px", gap: 24 }}>
        {/* Model breakdown table */}
        <div>
          <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
            Detailed Breakdown
          </p>
          <div style={{ background: "var(--bg-primary)", border: "1px solid var(--border-default)", borderRadius: 8, overflow: "hidden" }}>
            <table className="notion-table" style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left" }}>Model</th>
                  <th style={{ textAlign: "left" }}>Endpoint</th>
                  <th style={{ textAlign: "right" }}>Requests</th>
                  <th style={{ textAlign: "right" }}>Total Cost</th>
                </tr>
              </thead>
              <tbody>
                {(breakdown?.items ?? []).map((item, i) => (
                  <tr key={i}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: MODEL_COLORS[item.model] ?? "var(--chart-gray)" }} />
                        <span style={{ fontFamily: "monospace", fontSize: 13 }}>{item.model}</span>
                      </div>
                    </td>
                    <td style={{ color: "var(--text-secondary)", fontFamily: "monospace", fontSize: 13 }}>{item.endpoint}</td>
                    <td style={{ textAlign: "right", fontFamily: "monospace" }}>{(item.request_count ?? 0).toLocaleString()}</td>
                    <td style={{ textAlign: "right", fontFamily: "monospace" }}>${(item.total_cost ?? 0).toFixed(4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        
        {/* Cost Simulator */}
        <div>
           <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
            Migration Simulator
          </p>
          <CostSimulator 
            currentTotalCost={totalCost24h} 
            currentTotalTokens={totalTokensEstimates} 
          />
        </div>
      </div>
      </div>
    </div>
  );
}
