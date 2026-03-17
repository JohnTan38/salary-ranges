# Salary Ranges Dashboard — Design Document
**Date:** 2026-03-17
**Project:** National University Health System Salary Ranges Web App
**Approach:** Next.js 14 Full-Stack (Approach A)

---

## Overview

A modern, sleek interactive web app that visualises staff salary ranges from multi-sheet Excel files, powered by Claude AI insights. Built to showcase Claude AI capabilities for business intelligence use cases.

---

## Architecture & Tech Stack

```
Next.js 14 (App Router) — TypeScript — Tailwind CSS
├── /app
│   ├── page.tsx                  ← main dashboard
│   ├── api/
│   │   └── insights/route.ts     ← Anthropic API route (key stays server-side)
│   └── layout.tsx
├── /components
│   ├── Sidebar.tsx               ← upload + tab dropdown + AI panel
│   ├── ChartArea.tsx             ← clustered bar chart + title
│   └── DropZone.tsx              ← drag-drop / browse upload
├── /lib
│   ├── parseExcel.ts             ← xlsx sheet → grouped data
│   └── groupRanks.ts             ← auto-group I/II pairs
└── /public
    └── salary-ranges.xlsx        ← converted test file (seeded)
```

**Libraries:**
- `xlsx` — Excel parsing (client-side, no server round-trip)
- `recharts` — clustered bar chart (React-native, responsive)
- `@anthropic-ai/sdk` — server-side only, in the API route
- `react-dropzone` — drag-drop upload
- `tailwindcss` — styling

---

## UI Layout

```
┌─────────────────────────────────────────────────────────────────┐
│  National University Health System                    [logo/icon]│
├────────────────┬────────────────────────────────────────────────┤
│  SIDEBAR       │  MAIN AREA                                     │
│  (280px)       │                                                 │
│                │  Nursing Salary Ranges              [subtitle] │
│  ┌──────────┐  │                                                 │
│  │ Drop     │  │  ┌─────────────────────────────────────────┐  │
│  │ Excel    │  │  │                                         │  │
│  │ here or  │  │  │   Clustered Bar Chart (Recharts)        │  │
│  │ [Browse] │  │  │   X: grouped rank labels                │  │
│  └──────────┘  │  │   Y: salary (PHP ₱)                     │  │
│                │  │   Bars: Min / Max per grade level        │  │
│  Tab / Sheet   │  │                                         │  │
│  ┌──────────┐  │  └─────────────────────────────────────────┘  │
│  │Nursing ▼ │  │                                                 │
│  └──────────┘  │  ┌─────────────────────────────────────────┐  │
│                │  │  ✦ Claude AI Insights                   │  │
│  ─────────     │  │  Streaming business insight paragraph   │  │
│  AI Insights   │  │  with regenerate button                 │  │
│  (streaming)   │  └─────────────────────────────────────────┘  │
└────────────────┴────────────────────────────────────────────────┘
```

---

## Data Flow

1. User uploads `.xlsx` → `xlsx` parses all sheets client-side → stored in React state
2. Sidebar dropdown lists sheet names → selecting one triggers grouping logic
3. `groupRanks.ts` pairs `NM I / NM II`, `SSN I / SSN II`, etc. → feeds Recharts
4. On tab change → POST to `/api/insights` with sheet data → Claude streams insight → displayed below chart

---

## Grouping Logic

Rules applied to any sheet (generic, not Nursing-specific):
- Rows whose names differ only by ` I` / ` II` suffix → merged into one cluster group
- Standalone ranks (no pair) → single cluster with one bar set
- Sheet order preserved

**Nursing sheet result:**

| Cluster Group | Members | Bars |
|---|---|---|
| SNM | SNM | Min, Max |
| NM | NM I, NM II | NM I Min, NM I Max, NM II Min, NM II Max |
| ANC | ANC | Min, Max |
| SSN | SSN I, SSN II | 4 bars |
| SN | SN I, SN II | 4 bars |
| PEN | PEN | Min, Max |
| SEN | SEN I, SEN II | 4 bars |
| EN | EN I, EN II | 4 bars |

---

## Chart Specifications

- Recharts `<BarChart>` with `<Bar>` per series
- `barCategoryGap="20%"`, `barGap={2}`
- Legend: Min/Max color coding
- Tooltip on hover: rank name + exact salary
- Y-axis: `₱X,XXX` format (Philippine Peso)
- Responsive container — fills available width
- Chart title: `{SheetName} Salary Ranges`
- Page title: `National University Health System`

---

## Color Palette

| Token | Value | Use |
|---|---|---|
| Background | `#F8FAFF` | Page background |
| Primary | `#3B82F6` (blue-500) | Accents, active states |
| Dark accent | `#1D4ED8` (blue-700) | Max salary bars, header |
| Light bar | `#93C5FD` (blue-300) | Min salary bars |
| Grade II tint | slightly lighter variant | Grade II within clusters |
| Sidebar bg | `#EFF6FF` (blue-50) | Sidebar panel |

---

## Claude AI Integration

**Endpoint:** `POST /api/insights`
**Model:** `claude-sonnet-4-6`
**Streaming:** Yes (word-by-word via Vercel AI SDK or native streaming)

**Request body:**
```json
{
  "sheetName": "Nursing",
  "data": [{ "rank": "SNM", "min": 6820, "max": 11680 }, ...]
}
```

**System prompt:**
```
You are an HR compensation analyst at National University Health System.
Analyze the {sheetName} salary ranges and provide 3–5 sentences of business
insight: salary spread, grade differentials, outliers, and recommendations.
Be concise and professional.
```

**UX:**
- Skeleton loader while streaming
- Text streams in word-by-word
- "Regenerate Insight" button
- API key: `ANTHROPIC_API_KEY` in `.env.local` — never exposed to browser

---

## Security

- `@anthropic-ai/sdk` imported only inside server route
- API key never sent to or accessible from the browser
- File parsing is entirely client-side (no file data sent to server except aggregated salary rows for AI prompt)

---

## Seed Data

Convert `salary_ranges - nursing.csv` to `salary-ranges.xlsx` with a "Nursing" sheet as the default test file, seeded into `/public`.
