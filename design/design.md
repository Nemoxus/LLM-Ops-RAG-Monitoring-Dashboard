# Notion-Inspired Design Language
### Light & Dark Mode Design System for the Dashboard

---

## 1. Design Philosophy

Notion's UI succeeds because of what it *leaves out*. The principles to carry into the dashboard:

- **Content is the interface.** Borders, shadows, and decoration are minimized so data and text are the loudest thing on the page.
- **Whitespace does the organizing.** Sections are separated by spacing and subtle dividers, not heavy boxes or colored backgrounds.
- **Color is used sparingly and with intent.** The base palette is almost grayscale; color appears only for accents, status, and chart data — never as decoration.
- **Everything feels "quiet."** Low-contrast borders, soft shadows (or none), muted text colors for secondary information, and smooth-but-fast transitions.
- **Typography carries hierarchy**, not size jumps or color jumps. A page title is bold and large; everything else sits in 1–2 closely related sizes.
- **Rounded, but not bubbly.** Corners are softened (6–10px) without looking like a mobile app.

For the LLMOps dashboard, this translates to: white/near-black canvas, thin 1px dividers instead of card shadows, pastel chart colors, generous padding, and a single accent color (Notion blue) reserved for primary actions, links, and the "active" state.

---

## 2. Color System

All colors are expressed as CSS custom properties so the theme toggle can swap them by changing one attribute (`data-theme="light"` / `data-theme="dark"`).

### Light Mode

| Token | Value | Usage |
|---|---|---|
| `--bg-primary` | `#FFFFFF` | Main canvas / page background |
| `--bg-secondary` | `#F7F6F3` | Sidebar, hover backgrounds, subtle section fills |
| `--bg-tertiary` | `#F1F1EF` | Table header rows, input backgrounds |
| `--border-default` | `#E9E9E7` | Dividers, table borders, card outlines |
| `--border-subtle` | `rgba(55, 53, 47, 0.09)` | Very faint separators |
| `--text-primary` | `#37352F` | Headings, primary body text |
| `--text-secondary` | `#787774` | Captions, axis labels, metadata |
| `--text-tertiary` | `#9B9A97` | Placeholder text, disabled states |
| `--accent-blue` | `#2383E2` | Primary actions, links, active nav item, focus rings |
| `--accent-blue-soft` | `#E7F3FC` | Selected row / active background |

### Dark Mode

| Token | Value | Usage |
|---|---|---|
| `--bg-primary` | `#191919` | Main canvas / page background |
| `--bg-secondary` | `#202020` | Sidebar, hover backgrounds |
| `--bg-tertiary` | `#2F2F2F` | Table header rows, input backgrounds |
| `--border-default` | `rgba(255, 255, 255, 0.094)` | Dividers, table borders, card outlines |
| `--border-subtle` | `rgba(255, 255, 255, 0.055)` | Very faint separators |
| `--text-primary` | `#D4D4D4` | Headings, primary body text |
| `--text-secondary` | `#9B9B9B` | Captions, axis labels, metadata |
| `--text-tertiary` | `#6F6F6F` | Placeholder text, disabled states |
| `--accent-blue` | `#4B9FE6` | Primary actions, links, active nav item, focus rings (slightly lifted for dark bg) |
| `--accent-blue-soft` | `rgba(75, 159, 230, 0.13)` | Selected row / active background |

### Chart / Status Accent Palette (shared across both modes)

Notion's signature soft, desaturated tag colors — use these for chart series, badges, and status indicators. Each has a light-mode fill and a dark-mode fill:

| Name | Light fill | Dark fill | Typical use |
|---|---|---|---|
| Blue | `#A9D2F5` (line/fill: `#2383E2`) | `#2A4A63` (line: `#5BA8E8`) | Primary metric, "success" |
| Green | `#B9E4C9` (line: `#4CAF6E`) | `#2B4434` (line: `#6FCB91`) | Healthy/positive, "Done" |
| Yellow | `#F5E0A3` (line: `#D9A02B`) | `#4A3F22` (line: `#E8C468`) | Warnings, "Remaining" |
| Orange | `#F6D3B8` (line: `#E0763C`) | `#4A3322` (line: `#F08D5A`) | Cost/latency mid-range |
| Red | `#F5C2C0` (line: `#E03E3E`) | `#4A2626` (line: `#EC6B6B`) | Errors, critical alerts |
| Purple | `#D9CBF5` (line: `#9065D6`) | `#352B4A` (line: `#B79EF0`) | Secondary series, hallucination flags |
| Gray | `#E3E2E0` (line: `#9B9A97`) | `#3A3A3A` (line: `#9B9B9B`) | Neutral / "no data" |

> Use no more than 3–4 of these per chart. Reserve red exclusively for error/critical states so it stays meaningful.

---

## 3. Typography

- **Font family**: `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif` — Inter is the closest widely-available match to Notion's native font and renders identically across platforms.
- **Type scale** (kept deliberately small — hierarchy comes from weight and color, not size):

| Role | Size | Weight | Color token |
|---|---|---|---|
| Page title | 30–32px | 700 (bold) | `--text-primary` |
| Section heading | 18–20px | 600 (semibold) | `--text-primary` |
| Body / table text | 14px | 400 (regular) | `--text-primary` |
| Secondary / caption | 12–13px | 400 (regular) | `--text-secondary` |
| KPI big number | 32–36px | 700 (bold) | `--text-primary` |
| KPI label | 12px, uppercase, letter-spacing 0.04em | 500 (medium) | `--text-secondary` |

- Line height: 1.5 for body text, 1.2 for headings.
- Numbers in tables/charts use **tabular figures** (`font-variant-numeric: tabular-nums`) so columns of numbers align cleanly.

---

## 4. Spacing & Layout

- **Base unit**: 4px. All padding/margin values are multiples of 4 (4, 8, 12, 16, 24, 32, 48, 64).
- **Page padding**: 48px on desktop, 16px on mobile.
- **Card/table row height**: 36–40px — Notion's compact-but-breathable rhythm.
- **Max content width**: 1200–1400px, centered, so the dashboard doesn't feel like it's stretching on ultra-wide monitors.
- **Grid**: a 12-column CSS grid for the dashboard pages; KPI cards span 3 columns each (4 per row), charts span 6–12 columns depending on complexity.
- **Sidebar**: fixed width ~240px, `--bg-secondary` background, no border (separation comes from the background color difference alone).

---

## 5. Shape, Borders & Elevation

- **Border radius**: 8px for cards/panels, 6px for buttons and inputs, 4px for small tags/badges.
- **Borders over shadows**: most containers use a single `1px solid var(--border-default)` instead of `box-shadow`.
- **Shadows reserved for floating elements only** (dropdowns, modals, tooltips): a single soft shadow, e.g. `0 4px 12px rgba(0,0,0,0.08)` in light mode, `0 4px 12px rgba(0,0,0,0.4)` in dark mode.
- **No gradients on surfaces** — gradients are reserved for chart area-fills only (see Section 7).

---

## 6. Core Components

- **Sidebar navigation**: icon + label rows, 36px tall, `--text-secondary` color by default, switching to `--text-primary` + `--bg-tertiary` rounded background on hover/active. Active item additionally gets a small `--accent-blue` left-border or icon tint.
- **Top bar / breadcrumb**: thin, `--border-default` bottom border, breadcrumb trail in `--text-secondary` with `--text-primary` for the current page.
- **Cards / panels**: `--bg-primary` background, `1px solid var(--border-default)`, 8px radius, 16–24px internal padding. No drop shadow at rest.
- **Tables**: header row in `--bg-tertiary` with `--text-secondary` uppercase labels (12px, letter-spacing); body rows separated by `1px solid var(--border-subtle)`; row hover background `--bg-secondary`.
- **Buttons**:
  - Primary: `--accent-blue` background, white text, 6px radius, no border.
  - Secondary/default: transparent background, `1px solid var(--border-default)`, `--text-primary` text, `--bg-secondary` on hover.
- **Inputs / filters / dropdowns**: `--bg-tertiary` background, no border (or `1px solid var(--border-default)`), 6px radius, `--text-primary` text, `--text-tertiary` placeholder.
- **Tags / badges** (for model names, status, severity): pill-shaped (full radius), background from the Chart/Status Accent Palette "fill" color, text in the corresponding darker "line" shade.
- **Checkboxes / toggles**: small (16–18px), rounded, border `1px solid var(--border-default)`, checked state fills with `--accent-blue`.
- **Tooltips**: `--bg-tertiary` (light) or `#2F2F2F` (dark) background, `--text-primary` text, 6px radius, soft shadow, 12px font.

---

## 7. Data Visualization Styling

This directly maps to the chart-heavy LLMOps dashboard pages:

- **Gridlines**: very light (`--border-subtle`), horizontal only, dashed or solid 1px — never both axes gridded.
- **Axis labels**: 12px, `--text-secondary`, no axis title text where the chart context already makes the unit obvious.
- **Line charts**: 2px stroke in the chart's accent color, **smooth (monotone) curves**, with a soft linear-gradient area fill beneath the line fading from ~15% opacity of the accent color to fully transparent.
- **Data point labels**: small (11–12px) text directly above peaks/key points in `--text-secondary` — exactly like the percentage labels in the reference screenshot — rather than relying solely on hover tooltips.
- **Donut/pie charts**: 2–3 segments max per chart, soft palette colors, a large bold number + small gray label centered inside the donut hole (this is the single most "Notion" visual signature — reuse it for the KPI overview page).
- **Bar charts**: rounded top corners (4px), consistent gap between bars equal to ~40% of bar width, accent palette colors per series.
- **Heatmap calendar**: squares with 2px gap, 4px radius, color intensity scaled through 4–5 steps of a single accent hue (e.g., blue), with `--bg-tertiary` for "no data" cells.
- **KPI cards**: big bold number (Section 3 scale), small uppercase label below in `--text-secondary`, optional small sparkline or trend arrow in green/red from the accent palette — all inside a Section 6 "card" container.
- **Flame graph / waterfall**: each span is a rounded rectangle (4px) in a distinct accent palette color, with duration labels in `--text-secondary` to the right of each bar.
- **Embedding scatter plot**: small circular points (4–6px), accent palette colors by category/cluster, `--bg-secondary` plot background, axes hidden or minimal (embedding axes have no real meaning, so de-emphasize them).

---

## 8. Iconography

- Use a single consistent icon set throughout — **Lucide** (already available as `lucide-react`) matches Notion's line-icon style closely: 1.5–2px stroke weight, 16–20px size, no fill.
- Icons inherit `--text-secondary` color by default, switching to `--text-primary` or `--accent-blue` on hover/active.
- Avoid mixing filled and outline icon styles.

---

## 9. Motion & Interaction

- **Transition duration**: 120–180ms, `ease-in-out`, applied to background-color, border-color, and transform only — never to layout-affecting properties (avoids jank).
- **Hover states**: background color shifts from `--bg-primary` → `--bg-secondary` (or `--bg-secondary` → `--bg-tertiary`). No scale/zoom effects on hover for rows or buttons.
- **Page/section load**: a single subtle fade + 4px slide-up (200ms), staggered slightly per card — calm, not bouncy.
- **Live feed entries**: new rows slide down from the top with a 200ms ease, then settle — no flashing or color pulses.
- **Theme switch**: when toggled, animate background/text/border colors over ~200ms so the whole UI cross-fades rather than "snapping" between themes.

---

## 10. Theme Toggle — Design & Implementation

### Visual design
A small pill-shaped switch (Notion-settings style), placed in the top bar near the user/profile area:

- Track: 36×20px, fully rounded, `--bg-tertiary` background with `1px solid var(--border-default)`.
- Thumb: 16px circle, `--bg-primary` color, containing a tiny sun icon (light) or moon icon (dark), slides between left/right with a 180ms ease transition.
- "On" (dark mode) state: track background shifts to `--accent-blue` at low opacity (e.g., `rgba(75,159,230,0.25)`).

### Implementation approach

```css
:root[data-theme="light"] {
  --bg-primary: #FFFFFF;
  --bg-secondary: #F7F6F3;
  --bg-tertiary: #F1F1EF;
  --border-default: #E9E9E7;
  --text-primary: #37352F;
  --text-secondary: #787774;
  --accent-blue: #2383E2;
}

:root[data-theme="dark"] {
  --bg-primary: #191919;
  --bg-secondary: #202020;
  --bg-tertiary: #2F2F2F;
  --border-default: rgba(255,255,255,0.094);
  --text-primary: #D4D4D4;
  --text-secondary: #9B9B9B;
  --accent-blue: #4B9FE6;
}

* {
  transition: background-color 180ms ease, border-color 180ms ease, color 180ms ease;
}
```

```jsx
// Toggle component (React)
function ThemeToggle() {
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  return (
    <button
      onClick={() => setTheme(theme === "light" ? "dark" : "light")}
      aria-label="Toggle theme"
      className="theme-toggle"
    >
      {theme === "light" ? <Moon size={14} /> : <Sun size={14} />}
    </button>
  );
}
```

- Persist the user's choice (e.g., a settings/preferences store, or `localStorage` if building outside the Claude artifact sandbox — note that `localStorage` is **not** usable inside Claude.ai artifacts, so use in-memory state there).
- Default to the user's OS preference via `window.matchMedia('(prefers-color-scheme: dark)')` on first load, then let the toggle override it.

---

## 11. Applying This to the LLMOps Dashboard

Quick mapping back to the dashboard pages from the project plan:

- **Overview page**: KPI cards use the big-number-in-card pattern; the donut chart pattern (Section 7) is perfect for "% successful requests" or "% within latency SLA."
- **Latency/Cost pages**: line/area charts follow the smooth-curve + gradient-fill + point-label style from Section 7, in Blue/Orange from the accent palette.
- **Errors page**: stacked bar charts use Red/Orange/Gray from the accent palette; the heatmap calendar follows the single-hue intensity pattern.
- **Trace explorer**: standard table styling (Section 6) with status badges using the pill/tag pattern.
- **Sidebar + top bar**: exactly as described in Section 6, with the theme toggle living in the top-right corner.
- **Dark mode** isn't an inverted color scheme — it's a *separate, intentional* near-black palette (`#191919` base, not `#000000`), keeping the same low-contrast, "quiet" feeling as light mode.
