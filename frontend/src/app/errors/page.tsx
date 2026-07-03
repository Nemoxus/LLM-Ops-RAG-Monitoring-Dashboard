"use client";

import { useEffect, useState, useRef } from "react";
import { AlertTriangle, AlertCircle, Clock, CheckCircle } from "lucide-react";
import { ErrorStackedBar } from "@/components/charts/ErrorStackedBar";
import { PipelineFunnel } from "@/components/charts/PipelineFunnel";
import { fetchAlerts, fetchErrorBreakdown } from "@/lib/api";
import type { AlertListResponse, ErrorBreakdownResponse } from "@/types";
import { ExportButton } from "@/components/ExportButton";

export default function ErrorsPage() {
  const [alertsData, setAlertsData] = useState<AlertListResponse | null>(null);
  const [breakdown, setBreakdown] = useState<ErrorBreakdownResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [alr, bd] = await Promise.all([
          fetchAlerts({ limit: 10 }),
          fetchErrorBreakdown(30),
        ]);
        setAlertsData(alr);
        setBreakdown(bd);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const totalErrors = (breakdown?.data ?? []).reduce((acc, curr) => acc + curr.error + curr.timeout, 0);
  const totalRequests = (breakdown?.data ?? []).reduce((acc, curr) => acc + curr.total, 0);
  const errorRate = totalRequests > 0 ? (totalErrors / totalRequests) * 100 : 0;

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
            <AlertTriangle size={18} style={{ color: "var(--chart-red)" }} />
            <h1 style={{ fontSize: 30, fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.2 }}>
              Errors & Anomalies
            </h1>
          </div>
          <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            Monitor pipeline failures, timeouts, and system alerts
          </p>
        </div>
        <ExportButton targetRef={pageRef} csvData={alertsData?.alerts ?? []} filename="errors-report" />
      </div>

      <div ref={pageRef} style={{ padding: "4px" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginBottom: 32 }}>
        {loading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <div key={i} style={{ background: "var(--bg-primary)", border: "1px solid var(--border-default)", borderRadius: 8, padding: 20 }}>
              <div className="skeleton" style={{ height: 10, width: 80, marginBottom: 12 }} />
              <div className="skeleton" style={{ height: 28, width: 100 }} />
            </div>
          ))
        ) : (
          <>
            <div style={{ background: "var(--bg-primary)", border: "1px solid var(--border-default)", borderRadius: 8, padding: "20px 20px 16px" }}>
               <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>
                Error Rate (30d)
              </p>
              <p style={{ fontSize: 30, fontWeight: 700, color: "var(--text-primary)" }}>
                {errorRate.toFixed(2)}%
              </p>
              <p style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>{totalErrors.toLocaleString()} total errors</p>
            </div>
            
            <div style={{ background: "var(--bg-primary)", border: "1px solid var(--border-default)", borderRadius: 8, padding: "20px 20px 16px" }}>
               <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>
                Active Alerts
              </p>
              <p style={{ fontSize: 30, fontWeight: 700, color: "var(--chart-red)" }}>
                {alertsData?.alerts.filter(a => !a.resolved).length ?? 0}
              </p>
              <p style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>require attention</p>
            </div>
          </>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 24, marginBottom: 32 }}>
        {/* Stacked Bar Chart */}
        <div>
          <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
            Failure Breakdown by Status · Last 30 Days
          </p>
          <div style={{ background: "var(--bg-primary)", border: "1px solid var(--border-default)", borderRadius: 8, padding: 20 }}>
            {loading ? (
               <div className="skeleton" style={{ height: 280, width: "100%" }} />
             ) : (
               <ErrorStackedBar data={breakdown?.data ?? []} height={280} />
             )}
          </div>
        </div>

        {/* Funnel */}
        <div>
          <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
            Pipeline Funnel (Sample)
          </p>
          <div style={{ background: "var(--bg-primary)", border: "1px solid var(--border-default)", borderRadius: 8, padding: 20 }}>
            <PipelineFunnel height={280} />
          </div>
        </div>
      </div>

      {/* System Alerts */}
      <div>
        <p style={{ fontSize: 11, fontWeight: 500, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
          Recent System Alerts
        </p>
        <div style={{ background: "var(--bg-primary)", border: "1px solid var(--border-default)", borderRadius: 8, overflow: "hidden" }}>
          {loading ? (
            <div style={{ padding: 20 }}>Loading alerts...</div>
          ) : (alertsData?.alerts ?? []).length === 0 ? (
            <div style={{ padding: 20, fontSize: 13, color: "var(--text-secondary)" }}>
              No active alerts.
            </div>
          ) : (
            <table className="notion-table" style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left" }}>Status</th>
                  <th style={{ textAlign: "left" }}>Title</th>
                  <th style={{ textAlign: "left" }}>Severity</th>
                  <th style={{ textAlign: "right" }}>Time</th>
                </tr>
              </thead>
              <tbody>
                {alertsData?.alerts.map((alert: any) => (
                  <tr key={alert.alert_id} style={{ opacity: alert.resolved_at ? 0.6 : 1 }}>
                    <td style={{ width: 40 }}>
                      {alert.resolved_at ? (
                        <CheckCircle size={16} style={{ color: "var(--chart-green)" }} />
                      ) : (
                        <AlertCircle size={16} style={{ color: "var(--chart-red)" }} />
                      )}
                    </td>
                    <td>
                      <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-primary)" }}>
                        {alert.alert_type.replace(/_/g, " ").toUpperCase()}
                      </span>
                      <br/>
                      <span style={{ fontSize: 11, color: "var(--text-tertiary)" }}>
                        {alert.description}
                      </span>
                    </td>
                    <td>
                      <span
                        style={{
                          fontSize: 11,
                          padding: "2px 6px",
                          borderRadius: 4,
                          background: alert.severity === "critical" ? "var(--chart-red-fill)" : "var(--chart-yellow-fill)",
                          color: alert.severity === "critical" ? "var(--chart-red)" : "var(--chart-yellow)",
                        }}
                      >
                        {alert.severity}
                      </span>
                    </td>
                    <td style={{ textAlign: "right", fontSize: 12, color: "var(--text-secondary)" }}>
                      {new Date(alert.triggered_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
