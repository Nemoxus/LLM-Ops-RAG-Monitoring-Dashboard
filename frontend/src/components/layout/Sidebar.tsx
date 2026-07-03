"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Timer,
  DollarSign,
  Sparkles,
  AlertTriangle,
  Search,
  GitCompare,
  Zap,
  Map,
  Settings,
} from "lucide-react";
import { ThemeToggle } from "../ThemeToggle";

const NAV_ITEMS = [
  { href: "/overview",    label: "Overview",          icon: LayoutDashboard },
  { href: "/latency",     label: "Latency",            icon: Timer },
  { href: "/cost",        label: "Cost & Tokens",      icon: DollarSign },
  { href: "/quality",     label: "RAG Quality",        icon: Sparkles },
  { href: "/embeddings",  label: "Embedding Explorer", icon: Map },
  { href: "/errors",      label: "Errors",             icon: AlertTriangle },
  { href: "/traces",      label: "Trace Explorer",     icon: Search },
  { href: "/compare",     label: "A/B Compare",        icon: GitCompare },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      style={{
        display: "flex",
        flexDirection: "column",
        width: 240,
        minWidth: 240,
        height: "100vh",
        backgroundColor: "var(--bg-secondary)",
        borderRight: "none",
        flexShrink: 0,
      }}
    >
      {/* Logo */}
      <div style={{ padding: "24px 20px 16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: 6,
              backgroundColor: "var(--text-primary)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--bg-primary)",
              flexShrink: 0,
            }}
          >
            <Zap size={13} />
          </div>
          <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>
            LLM Monitor
          </span>
        </div>
      </div>

      {/* Section label */}
      <div style={{ padding: "4px 16px 6px" }}>
        <span
          style={{
            fontSize: 11,
            fontWeight: 500,
            color: "var(--text-tertiary)",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          Dashboards
        </span>
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: "0 8px 8px", display: "flex", flexDirection: "column", gap: 1, overflowY: "auto" }}>
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "5px 10px",
                borderRadius: 6,
                fontSize: 14,
                fontWeight: active ? 500 : 400,
                color: active ? "var(--text-primary)" : "var(--text-secondary)",
                backgroundColor: active ? "var(--bg-tertiary)" : "transparent",
                textDecoration: "none",
                transition: "background-color 120ms ease, color 120ms ease",
                borderLeft: active ? "2px solid var(--accent-blue)" : "2px solid transparent",
              }}
              onMouseEnter={(e) => {
                if (!active) {
                  (e.currentTarget as HTMLElement).style.backgroundColor = "var(--bg-tertiary)";
                  (e.currentTarget as HTMLElement).style.color = "var(--text-primary)";
                }
              }}
              onMouseLeave={(e) => {
                if (!active) {
                  (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
                  (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)";
                }
              }}
            >
              <Icon
                size={16}
                style={{ color: active ? "var(--accent-blue)" : "var(--text-secondary)", flexShrink: 0 }}
              />
              {label}
            </Link>
          );
        })}

        {/* Separator + Settings */}
        <div style={{ borderTop: "1px solid var(--border-subtle)", margin: "8px 2px", paddingTop: 6 }}>
          {(() => {
            const href = "/settings";
            const active = pathname === href;
            return (
              <Link
                href={href}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "5px 10px",
                  borderRadius: 6,
                  fontSize: 14,
                  fontWeight: active ? 500 : 400,
                  color: active ? "var(--text-primary)" : "var(--text-secondary)",
                  backgroundColor: active ? "var(--bg-tertiary)" : "transparent",
                  textDecoration: "none",
                  transition: "background-color 120ms ease, color 120ms ease",
                  borderLeft: active ? "2px solid var(--accent-blue)" : "2px solid transparent",
                }}
                onMouseEnter={(e) => {
                  if (!active) {
                    (e.currentTarget as HTMLElement).style.backgroundColor = "var(--bg-tertiary)";
                    (e.currentTarget as HTMLElement).style.color = "var(--text-primary)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!active) {
                    (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
                    (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)";
                  }
                }}
              >
                <Settings
                  size={16}
                  style={{ color: active ? "var(--accent-blue)" : "var(--text-secondary)", flexShrink: 0 }}
                />
                Settings
              </Link>
            );
          })()}
        </div>
      </nav>

      {/* Footer */}
      <div
        style={{
          padding: "12px 16px",
          borderTop: "1px solid var(--border-subtle)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="pulse-dot" />
          <span style={{ fontSize: 12, color: "var(--text-secondary)", fontWeight: 500 }}>
            Live
          </span>
        </div>
        <ThemeToggle />
      </div>
    </aside>
  );
}
