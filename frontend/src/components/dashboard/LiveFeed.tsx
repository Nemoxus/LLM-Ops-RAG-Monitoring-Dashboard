"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { formatMs, formatUSD, relativeTime } from "@/lib/utils";
import type { LiveFeedItem } from "@/types";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8000";
const MAX_ITEMS = 50;

const STATUS_STYLES: Record<string, { bg: string; color: string }> = {
  success: { bg: "var(--chart-green-fill)", color: "var(--chart-green)" },
  error:   { bg: "var(--chart-red-fill)",   color: "var(--chart-red)"   },
  timeout: { bg: "var(--chart-yellow-fill)", color: "var(--chart-yellow)" },
};

export function LiveFeed() {
  const [items, setItems] = useState<LiveFeedItem[]>([]);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let isMounted = true;
    let timeoutId: NodeJS.Timeout;

    function connect() {
      if (!isMounted) return;
      try {
        const ws = new WebSocket(`${WS_URL}/ws/live-feed`);
        wsRef.current = ws;
        ws.onopen = () => {
          if (isMounted) setConnected(true);
        };
        ws.onclose = () => {
          if (isMounted) {
            setConnected(false);
            timeoutId = setTimeout(connect, 3000);
          }
        };
        ws.onerror = () => ws.close();
        ws.onmessage = (event) => {
          if (!isMounted) return;
          try {
            const payload = JSON.parse(event.data);
            if (payload.type === "trace" && payload.data && payload.data.trace_id) {
              setItems((prev) => {
                if (prev.some((item) => item.trace_id === payload.data.trace_id)) {
                  return prev;
                }
                return [payload.data, ...prev].slice(0, MAX_ITEMS);
              });
            }
          } catch {
            // ping/pong
          }
        };
      } catch {
        if (isMounted) {
          timeoutId = setTimeout(connect, 3000);
        }
      }
    }

    connect();

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
      if (wsRef.current) {
        // Remove onclose handler before closing so we don't trigger a reconnect
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, []);

  return (
    <div
      style={{
        background: "var(--bg-primary)",
        border: "1px solid var(--border-default)",
        borderRadius: 8,
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 20px",
          borderBottom: "1px solid var(--border-default)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              backgroundColor: connected ? "var(--chart-green)" : "var(--text-tertiary)",
              display: "inline-block",
            }}
          />
          <h3 style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>
            Live Feed
          </h3>
          {connected && (
            <span
              style={{
                fontSize: 10,
                padding: "2px 7px",
                borderRadius: 4,
                background: "var(--chart-green-fill)",
                color: "var(--chart-green)",
                fontWeight: 600,
                letterSpacing: "0.04em",
              }}
            >
              LIVE
            </span>
          )}
        </div>
        <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>
          {items.length} recent
        </span>
      </div>

      {/* Feed */}
      <div style={{ height: 220, overflowY: "auto" }}>
        {items.length === 0 ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              height: "100%",
            }}
          >
            <p style={{ fontSize: 12, color: "var(--text-tertiary)" }}>
              {connected ? "Waiting for requests…" : "Connecting…"}
            </p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {items.map((item) => {
              const ss = STATUS_STYLES[item.status] ?? STATUS_STYLES.success;
              return (
                <motion.div
                  key={item.trace_id}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "7px 20px",
                    borderBottom: "1px solid var(--border-subtle)",
                    transition: "background 120ms ease",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.backgroundColor = "var(--bg-secondary)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
                  }}
                >
                  <span
                    style={{
                      padding: "2px 8px",
                      borderRadius: 100,
                      fontSize: 10,
                      fontWeight: 500,
                      backgroundColor: ss.bg,
                      color: ss.color,
                      flexShrink: 0,
                    }}
                  >
                    {item.status}
                  </span>
                  <span
                    style={{
                      fontSize: 12,
                      color: "var(--text-primary)",
                      fontFamily: "monospace",
                      maxWidth: 130,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {item.endpoint}
                  </span>
                  <span style={{ fontSize: 11, color: "var(--text-secondary)", flexShrink: 0 }}>
                    {item.model.split("-").slice(0, 2).join("-")}
                  </span>
                  <div style={{ flex: 1, display: "flex", justifyContent: "flex-end", gap: 16, alignItems: "center" }}>
                    <span style={{ fontSize: 11, color: "var(--text-secondary)", fontFamily: "monospace" }}>
                      {formatMs(item.total_latency_ms)}
                    </span>
                    <span style={{ fontSize: 11, color: "var(--text-secondary)", fontFamily: "monospace" }}>
                      {formatUSD(item.total_cost_usd)}
                    </span>
                    <span style={{ fontSize: 10, color: "var(--text-tertiary)" }}>
                      {relativeTime(item.timestamp)}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
