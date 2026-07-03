"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return <div style={{ width: 36, height: 20 }} />

  const isDark =
    theme === "dark" ||
    (theme === "system" &&
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches)

  return (
    <button
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label="Toggle theme"
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        width: 36,
        height: 20,
        borderRadius: 20,
        border: "1px solid var(--border-default)",
        backgroundColor: isDark ? "rgba(75,159,230,0.22)" : "var(--bg-tertiary)",
        cursor: "pointer",
        padding: 2,
        transition: "background-color 180ms ease, border-color 180ms ease",
        flexShrink: 0,
        outline: "none",
      }}
    >
      <span
        style={{
          position: "absolute",
          width: 14,
          height: 14,
          borderRadius: "50%",
          backgroundColor: "var(--bg-primary)",
          boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
          left: isDark ? "calc(100% - 16px)" : 2,
          transition: "left 180ms ease",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {isDark ? (
          <Moon size={8} style={{ color: "var(--accent-blue)" }} />
        ) : (
          <Sun size={8} style={{ color: "var(--text-secondary)" }} />
        )}
      </span>
    </button>
  )
}
