# Generic XLSX Viewer — Design Doc
_2026-03-18_

## Goal

Extend the existing salary-ranges viewer so it works correctly with any two-column time-series xlsx (e.g. Singapore SORA interest rates) in addition to the existing three-column salary-range format. Three concrete deliverables:

1. **Auto-detect data shape** — parser infers `range` vs `timeseries` mode from column count.
2. **Context-aware Claude insights** — prompt adapts to file/sheet context instead of hardcoding NUHS HR framing.
3. **Dynamic page title** — chart heading shows `{filename stem} — {sheetName}`.

---

## Data Layer

### Shape detection (`lib/parseExcel.ts`)

Column count of first data row determines mode:

| Columns | Types | Mode |
|---------|-------|------|
| 3 | `string, number, number` | `range` |
| 2 | `string, number` | `timeseries` |
| other | — | sheet skipped |

### Updated types

```ts
export type SheetMode = 'range' | 'timeseries'

export interface TimeSeriesRow { label: string; value: number }

export type SheetEntry =
  | { mode: 'range';      rows: RankRow[] }
  | { mode: 'timeseries'; rows: TimeSeriesRow[] }

export type SheetData = Record<string, SheetEntry>
```

`groupRanks` / `buildChartData` are unchanged — only called when `mode === 'range'`.

---

## Title & Header

- **Chart `<h2>`**: `{filenameStem} — {sheetName}` (e.g. `sora — 3m`)
- Filename stem = filename without extension, lowercased.
- Derived from existing `loadedFile` state in `page.tsx` — no new state required.
- Top blue NUHS banner is unchanged.

---

## Timeseries Chart Component (`components/TimeSeriesChart.tsx`)

Props:
```ts
interface TimeSeriesChartProps {
  data: TimeSeriesRow[]
  sheetName: string
  filenameStem: string
  chartType: 'bar' | 'line'
  onToggle: () => void
}
```

- **Bar mode**: single sky-blue `<Bar>`, same Recharts `<BarChart>` shell as `ChartArea`
- **Line mode**: `<LineChart>` with smooth `<Line>`, dot per data point
- **Toggle**: pill button `Bar | Line` top-right of chart area; resets to `'bar'` on new file upload
- Y-axis: raw number, no currency prefix
- Tooltip: period label + value

Toggle state (`tsChartType`) lives in `page.tsx`, reset on `handleFile`.

---

## Insights API (`app/api/insights/route.ts`)

Two new request fields: `fileName: string`, `mode: SheetMode`.

**Range mode prompt** (existing — unchanged):\
NUHS HR compensation analyst framing.

**Timeseries mode prompt** (new):
```
You are a financial data analyst.
Analyze the following {fileName} — {sheetName} data in exactly 2–3 sentences (~100 words max).
Cover: overall trend, notable inflections, and one key observation or outlook.
Be concise and professional. Paragraph form only. No bullet points. No headers.

Data:
{label}: {value}
...
```

Serialisation: `{label}: {value}` lines (no S$ / min/max framing).

---

## Files Changed

| File | Change |
|------|--------|
| `lib/parseExcel.ts` | Add `SheetMode`, `TimeSeriesRow`, `SheetEntry`; detection logic |
| `app/page.tsx` | Thread `mode` + `fileName` through state; add `tsChartType` toggle state; update `fetchInsight` call; update title derivation |
| `components/ChartArea.tsx` | Accept `filenameStem` prop; update title rendering |
| `components/TimeSeriesChart.tsx` | **New** — line/bar toggle chart for timeseries data |
| `app/api/insights/route.ts` | Accept `fileName` + `mode`; branch prompt by mode |

`lib/groupRanks.ts` and `lib/buildChartData.ts` are **not changed**.

---

## Testing

- Upload `sora.xlsx` → timeseries mode detected, chart renders, toggle works, insights reflect SORA context, title shows `sora — 3m`
- Upload original `salary-ranges.xlsx` → range mode, existing behaviour unchanged
- Upload xlsx with unrecognised column shape → sheet skipped, upload error shown
- Toggle button resets to `bar` on new file upload
