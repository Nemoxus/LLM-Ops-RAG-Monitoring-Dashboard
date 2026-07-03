"use client";

import { useEffect, useRef, useState } from "react";

const SECTIONS = [
  { id: "api-keys",     label: "API Keys" },
  { id: "models",       label: "Model Configuration" },
  { id: "rag-pipeline", label: "RAG Pipeline" },
  { id: "anomaly",      label: "Anomaly Detection" },
  { id: "preferences",  label: "Preferences" },
];

export function SettingsSectionNav() {
  const [activeId, setActiveId] = useState("api-keys");
  const observersRef = useRef<IntersectionObserver[]>([]);

  useEffect(() => {
    // Clean up previous observers
    observersRef.current.forEach((obs) => obs.disconnect());
    observersRef.current = [];

    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setActiveId(id);
        },
        { rootMargin: "-30% 0px -60% 0px", threshold: 0 },
      );
      obs.observe(el);
      observersRef.current.push(obs);
    });

    return () => observersRef.current.forEach((obs) => obs.disconnect());
  }, []);

  return (
    <nav
      style={{
        position: "sticky",
        top: 32,
        display: "flex",
        flexDirection: "column",
        gap: 2,
      }}
    >
      <p style={{
        fontSize: 11,
        fontWeight: 500,
        color: "var(--text-tertiary)",
        textTransform: "uppercase",
        letterSpacing: "0.06em",
        marginBottom: 8,
        paddingLeft: 10,
      }}>
        On this page
      </p>
      {SECTIONS.map(({ id, label }) => {
        const active = id === activeId;
        return (
          <a
            key={id}
            href={`#${id}`}
            onClick={(e) => {
              e.preventDefault();
              document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            style={{
              display: "block",
              padding: "6px 10px",
              borderRadius: 6,
              fontSize: 14,
              fontWeight: active ? 500 : 400,
              color: active ? "var(--text-primary)" : "var(--text-secondary)",
              backgroundColor: active ? "var(--bg-secondary)" : "transparent",
              borderLeft: active ? "2px solid var(--accent-blue)" : "2px solid transparent",
              textDecoration: "none",
              transition: "background-color 150ms ease, color 150ms ease, border-color 150ms ease",
            }}
          >
            {label}
          </a>
        );
      })}
    </nav>
  );
}
