# Generic XLSX Viewer Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Extend the xlsx viewer to auto-detect `range` vs `timeseries` data shape, render an appropriate chart (with line/bar toggle for timeseries), adapt the Claude insights prompt to file context, and display a `{filename} — {sheetName}` title.

**Architecture:** Shape detection in `parseExcelBuffer` (column count heuristic); `SheetData` becomes a discriminated union; `page.tsx` routes to `ChartArea` (range) or `TimeSeriesChart` (timeseries); insights API branches prompt by `mode`; title derived from `loadedFile` stem + active sheet name.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Recharts (BarChart + LineChart already installed), xlsx, @anthropic-ai/sdk, Jest + ts-jest.

**Test command:** `npm test`
**Dev server:** `npm run dev`

---

### Task 1: Update `parseExcel.ts` — add types and shape detection

**Files:**
- Modify: `lib/parseExcel.ts`
- Modify: `__tests__/lib/parseExcel.test.ts`

**Step 1: Add failing tests for timeseries parsing**

Open `__tests__/lib/parseExcel.test.ts` and append these test cases **inside** the existing `describe('parseExcelBuffer', ...)` block, after the existing tests:

```ts
it('detects timeseries mode for 2-column sheets', () => {
  const buf = makeBuffer({
    '3m': [
      [null, '3 month'],
      ['Q3 2024', 3.6],
      ['Q4 2024', 3.35],
    ],
  })
  const result = parseExcelBuffer(buf)
  expect(result['3m'].mode).toBe('timeseries')
})

it('parses timeseries rows correctly', () => {
  const buf = makeBuffer({
    '3m': [
      [null, '3 month'],
      ['Q3 2024', 3.6],
      ['Q4 2024', 3.35],
    ],
  })
  const result = parseExcelBuffer(buf)
  if (result['3m'].mode !== 'timeseries') throw new Error('wrong mode')
  expect(result['3m'].rows).toEqual([
    { label: 'Q3 2024', value: 3.6 },
    { label: 'Q4 2024', value: 3.35 },
  ])
})

it('detects range mode for 3-column sheets', () => {
  const buf = makeBuffer({
    Nursing: [['', 'Minimum', 'Maximum'], ['SNM', 6820, 11680]],
  })
  const result = parseExcelBuffer(buf)
  expect(result['Nursing'].mode).toBe('range')
})

it('skips sheets with unrecognised column shape', () => {
  const buf = makeBuffer({
    Weird: [['A', 'B', 'C', 'D'], ['x', 1, 2, 3]],
  })
  const result = parseExcelBuffer(buf)
  expect(Object.keys(result)).toHaveLength(0)
})
```

**Step 2: Run tests — expect failures**

```
npm test -- --testPathPattern=parseExcel
```

Expected: 4 failures (type errors and logic mismatches).

**Step 3: Rewrite `lib/parseExcel.ts`**

Replace the entire file with:

```ts
import * as XLSX from 'xlsx'
import { RankRow } from './groupRanks'

export type SheetMode = 'range' | 'timeseries'

export interface TimeSeriesRow {
  label: string
  value: number
}

export type SheetEntry =
  | { mode: 'range'; rows: RankRow[] }
  | { mode: 'timeseries'; rows: TimeSeriesRow[] }

export type SheetData = Record<string, SheetEntry>

export function parseExcelBuffer(buffer: ArrayBuffer): SheetData {
  const wb = XLSX.read(buffer)
  const result: SheetData = {}

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName]
    const all = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1 }) as unknown[][]
    const dataRows = all.slice(1).filter(
      (row): row is unknown[] =>
        Array.isArray(row) && row.length > 0 && typeof row[0] === 'string' && (row[0] as string).trim() !== ''
    )
    if (dataRows.length === 0) continue

    const first = dataRows[0]

    if (
      first.length >= 3 &&
      typeof first[1] === 'number' &&
      typeof first[2] === 'number'
    ) {
      // range mode: [rank, min, max]
      result[sheetName] = {
        mode: 'range',
        rows: dataRows.map(r => ({
          rank: String(r[0]).trim(),
          min: Number(r[1]),
          max: Number(r[2]),
        })),
      }
    } else if (
      first.length >= 2 &&
      typeof first[1] === 'number'
    ) {
      // timeseries mode: [label, value]
      result[sheetName] = {
        mode: 'timeseries',
        rows: dataRows.map(r => ({
          label: String(r[0]).trim(),
          value: Number(r[1]),
        })),
      }
    }
    // else: unrecognised shape — skip sheet
  }

  return result
}
```

**Step 4: Run tests — expect all pass**

```
npm test -- --testPathPattern=parseExcel
```

Expected: all tests GREEN (old + new).

**Step 5: Commit**

```bash
git add lib/parseExcel.ts __tests__/lib/parseExcel.test.ts
git commit -m "feat: detect range vs timeseries shape in parseExcelBuffer"
```

---

### Task 2: Fix `page.tsx` — thread new SheetData shape through state

**Files:**
- Modify: `app/page.tsx`

The `SheetData` type changed from `Record<string, RankRow[]>` to `Record<string, SheetEntry>`. `page.tsx` must be updated accordingly.

**Step 1: No new test needed** — this is wiring; covered by integration behaviour. Compile errors will guide correctness.

**Step 2: Run TypeScript check to see current errors**

```
npx tsc --noEmit
```

Note all errors in `app/page.tsx`.

**Step 3: Rewrite `app/page.tsx`**

Replace entirely with:

```tsx
'use client'
import { useState, useCallback, useEffect } from 'react'
import Sidebar from '@/components/Sidebar'
import ChartArea from '@/components/ChartArea'
import InsightPanel from '@/components/InsightPanel'
import TimeSeriesChart from '@/components/TimeSeriesChart'
import { parseExcelBuffer, SheetData } from '@/lib/parseExcel'
import { groupRanks } from '@/lib/groupRanks'
import { buildChartData, buildBarSeries, buildGroupLegend, ChartEntry, BarSeries, GroupLegendItem } from '@/lib/buildChartData'

export default function Home() {
  const [sheetData, setSheetData] = useState<SheetData>({})
  const [activeSheet, setActiveSheet] = useState<string>('')
  const [chartData, setChartData] = useState<ChartEntry[]>([])
  const [barSeries, setBarSeries] = useState<BarSeries[]>([])
  const [groupLegend, setGroupLegend] = useState<GroupLegendItem[]>([])
  const [insight, setInsight] = useState('')
  const [insightLoading, setInsightLoading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [loadedFile, setLoadedFile] = useState('')
  const [tsChartType, setTsChartType] = useState<'bar' | 'line'>('bar')

  const filenameStem = loadedFile.replace(/\.[^.]+$/, '').toLowerCase()

  const handleFile = useCallback((buffer: ArrayBuffer, fileName: string) => {
    try {
      const parsed = parseExcelBuffer(buffer)
      if (Object.keys(parsed).length === 0) {
        setUploadError('No data found — check that your sheet has rank, min and max columns.')
        return
      }
      setUploadError('')
      setLoadedFile(fileName)
      setSheetData(parsed)
      setInsight('')
      setTsChartType('bar')
      const first = Object.keys(parsed)[0] ?? ''
      setActiveSheet(first)
    } catch (err) {
      console.error('Failed to parse Excel file:', err)
      setUploadError('Could not read the file. Make sure it is a valid .xlsx workbook.')
    }
  }, [])

  const fetchInsight = useCallback(async (
    sheet: string,
    data: SheetData,
    fileName: string,
    signal: AbortSignal
  ) => {
    const entry = data[sheet]
    if (!sheet || !entry) return
    setInsight('')
    setInsightLoading(true)
    try {
      const res = await fetch('/api/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sheetName: sheet,
          data: entry.rows,
          fileName,
          mode: entry.mode,
        }),
        signal,
      })
      if (!res.body) return
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let text = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        text += decoder.decode(value, { stream: true })
        setInsight(text)
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') console.error('Insight fetch error:', err)
    } finally {
      setInsightLoading(false)
    }
  }, [])

  useEffect(() => {
    const entry = sheetData[activeSheet]
    if (!activeSheet || !entry) return

    if (entry.mode === 'range') {
      const groups = groupRanks(entry.rows)
      setChartData(buildChartData(groups))
      setBarSeries(buildBarSeries(groups))
      setGroupLegend(buildGroupLegend(groups))
    } else {
      setChartData([])
      setBarSeries([])
      setGroupLegend([])
    }

    const controller = new AbortController()
    fetchInsight(activeSheet, sheetData, loadedFile, controller.signal)
    return () => controller.abort()
  }, [activeSheet, sheetData, loadedFile, fetchInsight])

  useEffect(() => {
    fetch('/salary_ranges.xlsx')
      .then(r => r.arrayBuffer())
      .then(buf => handleFile(buf, 'salary_ranges.xlsx'))
      .catch(() => {})
  }, [handleFile])

  const activeEntry = sheetData[activeSheet]

  return (
    <div className="flex flex-col min-h-screen">
      <header className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-blue-700 to-blue-500 shadow-md">
        <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
        </div>
        <h1 className="text-white text-xl font-bold tracking-tight">
          National University Health System
        </h1>
        <span className="ml-auto text-blue-200 text-xs font-medium">Powered by Claude AI</span>
      </header>

      <div className="flex flex-1">
        <Sidebar
          sheetNames={Object.keys(sheetData)}
          activeSheet={activeSheet}
          onSheetChange={setActiveSheet}
          onFile={handleFile}
          onFileReject={msg => setUploadError(msg)}
          uploadError={uploadError}
          loadedFile={loadedFile}
        />
        <main className="flex-1 flex flex-col min-w-0">
          {activeEntry?.mode === 'timeseries' ? (
            <TimeSeriesChart
              data={activeEntry.rows}
              sheetName={activeSheet}
              filenameStem={filenameStem}
              chartType={tsChartType}
              onToggle={() => setTsChartType(t => t === 'bar' ? 'line' : 'bar')}
            />
          ) : (
            <ChartArea
              sheetName={activeSheet}
              filenameStem={filenameStem}
              data={chartData}
              series={barSeries}
              groupLegend={groupLegend}
            />
          )}
          <InsightPanel
            insight={insight}
            insightLoading={insightLoading}
            onRegenerate={() => {
              const controller = new AbortController()
              fetchInsight(activeSheet, sheetData, loadedFile, controller.signal)
            }}
          />
        </main>
      </div>
    </div>
  )
}
```

**Step 4: Run TypeScript check**

```
npx tsc --noEmit
```

Expected: errors only in components not yet updated (ChartArea, TimeSeriesChart missing, InsightPanel placeholder). That's fine — proceed.

**Step 5: Commit**

```bash
git add app/page.tsx
git commit -m "feat: route range vs timeseries in page.tsx; add tsChartType toggle state"
```

---

### Task 3: Update `ChartArea.tsx` — accept `filenameStem`, new title format

**Files:**
- Modify: `components/ChartArea.tsx`

**Step 1: Update `ChartArea.tsx`**

Change the props interface and title logic:

```tsx
interface ChartAreaProps {
  sheetName: string
  filenameStem: string   // ← new
  data: ChartEntry[]
  series: BarSeries[]
  groupLegend: GroupLegendItem[]
}
```

Replace the title derivation lines (currently lines 56–57):

```tsx
// OLD — remove these two lines:
const words = sheetName.split(' ')
const title = words.map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') + ' Salary Ranges'

// NEW — replace with:
const title = filenameStem && sheetName ? `${filenameStem} — ${sheetName}` : sheetName
```

Also update the empty-state message to be generic:

```tsx
// OLD:
Upload an Excel file to visualise salary ranges
// NEW:
Upload an Excel file to visualise data
```

And remove the subtitle line `Monthly salary in Singapore Dollar (S$)` — it's salary-specific. Replace with a neutral subtitle derived from context (just remove the `<p>` tag entirely or leave it blank — removing is cleaner).

Full updated `export default function ChartArea(...)`:

```tsx
export default function ChartArea({ sheetName, filenameStem, data, series, groupLegend }: ChartAreaProps) {
  if (data.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-blue-200 text-lg font-light">
        Upload an Excel file to visualise data
      </div>
    )
  }

  const title = filenameStem && sheetName ? `${filenameStem} — ${sheetName}` : sheetName

  return (
    <div className="flex-1 flex flex-col gap-2 p-8 pb-4">
      <h2 className="text-2xl font-bold text-blue-800 tracking-tight">{title}</h2>

      <ResponsiveContainer width="100%" height={400}>
        {/* ...rest unchanged... */}
```

Apply the change with the Edit tool — do NOT rewrite the entire file; only touch the interface, the title derivation, and the empty-state text.

**Step 2: TypeScript check**

```
npx tsc --noEmit
```

Expected: ChartArea errors gone. Only `TimeSeriesChart` missing.

**Step 3: Commit**

```bash
git add components/ChartArea.tsx
git commit -m "feat: dynamic title (filenameStem — sheetName) in ChartArea"
```

---

### Task 4: Create `TimeSeriesChart.tsx`

**Files:**
- Create: `components/TimeSeriesChart.tsx`

**Step 1: Create the component**

```tsx
'use client'
import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { TimeSeriesRow } from '@/lib/parseExcel'

interface TimeSeriesChartProps {
  data: TimeSeriesRow[]
  sheetName: string
  filenameStem: string
  chartType: 'bar' | 'line'
  onToggle: () => void
}

export default function TimeSeriesChart({
  data, sheetName, filenameStem, chartType, onToggle,
}: TimeSeriesChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-blue-200 text-lg font-light">
        Upload an Excel file to visualise data
      </div>
    )
  }

  const title = filenameStem && sheetName ? `${filenameStem} — ${sheetName}` : sheetName
  const chartData = data.map(r => ({ label: r.label, value: r.value }))

  const commonAxisProps = {
    xAxis: (
      <XAxis
        dataKey="label"
        tick={{ fill: '#1E40AF', fontSize: 12, fontWeight: 700 }}
        axisLine={{ stroke: '#BFDBFE' }}
        tickLine={false}
      />
    ),
    yAxis: (
      <YAxis
        tick={{ fill: '#6B7280', fontSize: 11 }}
        axisLine={false}
        tickLine={false}
        width={50}
      />
    ),
    grid: <CartesianGrid strokeDasharray="3 3" stroke="#DBEAFE" vertical={false} />,
    tooltip: (
      <Tooltip
        contentStyle={{
          borderRadius: '0.75rem',
          border: '1px solid #BFDBFE',
          boxShadow: '0 4px 12px -2px rgb(0 0 0 / 0.12)',
          fontSize: '12px',
        }}
      />
    ),
  }

  return (
    <div className="flex-1 flex flex-col gap-2 p-8 pb-4">
      <div className="flex items-start justify-between">
        <h2 className="text-2xl font-bold text-blue-800 tracking-tight">{title}</h2>
        <div className="flex rounded-lg border border-blue-200 overflow-hidden text-xs font-semibold">
          <button
            onClick={() => chartType === 'line' && onToggle()}
            className={`px-3 py-1.5 transition-colors ${
              chartType === 'bar'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-blue-500 hover:bg-blue-50'
            }`}
          >
            Bar
          </button>
          <button
            onClick={() => chartType === 'bar' && onToggle()}
            className={`px-3 py-1.5 transition-colors ${
              chartType === 'line'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-blue-500 hover:bg-blue-50'
            }`}
          >
            Line
          </button>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={400}>
        {chartType === 'bar' ? (
          <BarChart data={chartData} margin={{ top: 12, right: 24, left: 10, bottom: 8 }} barSize={32}>
            {commonAxisProps.grid}
            {commonAxisProps.xAxis}
            {commonAxisProps.yAxis}
            {commonAxisProps.tooltip}
            <Bar dataKey="value" fill="#0284C7" radius={[4, 4, 0, 0]} />
          </BarChart>
        ) : (
          <LineChart data={chartData} margin={{ top: 12, right: 24, left: 10, bottom: 8 }}>
            {commonAxisProps.grid}
            {commonAxisProps.xAxis}
            {commonAxisProps.yAxis}
            {commonAxisProps.tooltip}
            <Line
              type="monotone"
              dataKey="value"
              stroke="#0284C7"
              strokeWidth={2.5}
              dot={{ fill: '#0284C7', r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}
```

**Step 2: TypeScript check**

```
npx tsc --noEmit
```

Expected: no errors (or only the API route errors from next task).

**Step 3: Commit**

```bash
git add components/TimeSeriesChart.tsx
git commit -m "feat: add TimeSeriesChart with bar/line toggle"
```

---

### Task 5: Update insights API route — context-aware prompt

**Files:**
- Modify: `app/api/insights/route.ts`

**Step 1: Update the route**

Replace the entire file:

```ts
import Anthropic from '@anthropic-ai/sdk'
import { NextRequest } from 'next/server'
import { SheetMode, TimeSeriesRow } from '@/lib/parseExcel'
import { RankRow } from '@/lib/groupRanks'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return new Response('API key not configured', { status: 503 })
  }

  let sheetName: string,
    fileName: string,
    mode: SheetMode,
    data: RankRow[] | TimeSeriesRow[]

  try {
    const body = await req.json()
    sheetName = body.sheetName
    fileName = body.fileName ?? ''
    mode = body.mode
    data = body.data
    if (
      typeof sheetName !== 'string' || !sheetName ||
      !Array.isArray(data) ||
      (mode !== 'range' && mode !== 'timeseries')
    ) {
      return new Response('Invalid request body', { status: 400 })
    }
  } catch {
    return new Response('Invalid JSON', { status: 400 })
  }

  const encoder = new TextEncoder()
  const fileLabel = fileName.replace(/\.[^.]+$/, '').toLowerCase()
  const contextLabel = fileLabel ? `${fileLabel} — ${sheetName}` : sheetName

  let tableText: string
  let prompt: string

  if (mode === 'range') {
    const rangeData = data as RankRow[]
    tableText = rangeData
      .map(r => `  ${r.rank}: Min S$${r.min.toLocaleString()} / Max S$${r.max.toLocaleString()}`)
      .join('\n')
    prompt = `You are an HR compensation analyst at National University Health System (NUHS).
Analyze the following ${sheetName} department salary ranges in exactly 2–3 sentences (~100 words max).
Cover: salary spread, top/bottom positions, and one key observation or recommendation.
Be concise and professional. Paragraph form only. No bullet points. No headers.

Salary data:
${tableText}`
  } else {
    const tsData = data as TimeSeriesRow[]
    tableText = tsData.map(r => `  ${r.label}: ${r.value}`).join('\n')
    prompt = `You are a financial data analyst.
Analyze the following ${contextLabel} data in exactly 2–3 sentences (~100 words max).
Cover: overall trend, notable inflections, and one key observation or outlook.
Be concise and professional. Paragraph form only. No bullet points. No headers.

Data:
${tableText}`
  }

  try {
    const stream = await client.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 140,
      messages: [{ role: 'user', content: prompt }],
    })

    const readable = new ReadableStream({
      async start(controller) {
        for await (const event of stream) {
          if (
            event.type === 'content_block_delta' &&
            event.delta.type === 'text_delta'
          ) {
            controller.enqueue(encoder.encode(event.delta.text))
          }
        }
        controller.close()
      },
    })

    return new Response(readable, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  } catch (err) {
    console.error('Anthropic API error:', err)
    return new Response('Failed to generate insight', { status: 502 })
  }
}
```

**Step 2: TypeScript check — expect clean**

```
npx tsc --noEmit
```

Expected: 0 errors.

**Step 3: Run all tests**

```
npm test
```

Expected: all GREEN.

**Step 4: Commit**

```bash
git add app/api/insights/route.ts
git commit -m "feat: context-aware insights prompt — branches on range vs timeseries mode"
```

---

### Task 6: Minor UX polish — update placeholder text in `InsightPanel` and `Sidebar`

**Files:**
- Modify: `components/InsightPanel.tsx`
- Modify: `components/Sidebar.tsx`

**Step 1: Update InsightPanel placeholder**

In `components/InsightPanel.tsx`, change line 39:

```tsx
// OLD:
<p className="text-blue-300 italic">Upload an Excel file to generate AI-powered salary insights.</p>
// NEW:
<p className="text-blue-300 italic">Upload an Excel file to generate AI-powered insights.</p>
```

**Step 2: Update Sidebar label**

In `components/Sidebar.tsx`, change "Department Tab" to "Worksheet":

```tsx
// OLD:
<p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-2">Department Tab</p>
// NEW:
<p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-2">Worksheet</p>
```

**Step 3: Run all tests**

```
npm test
```

Expected: all GREEN.

**Step 4: Commit**

```bash
git add components/InsightPanel.tsx components/Sidebar.tsx
git commit -m "fix: generic placeholder text in InsightPanel and Sidebar"
```

---

### Task 7: End-to-end verification

**Step 1: Start dev server**

```
npm run dev
```

**Step 2: Verify default load (salary_ranges.xlsx)**

- Title shows `salary_ranges — {sheetName}` (e.g. `salary_ranges — Nursing`)
- Clustered bar chart renders with colour families
- Claude insight references department/salary context
- Sidebar dropdown says "Worksheet"

**Step 3: Upload `sora.xlsx`**

- Title shows `sora — 3m`
- Single bar chart renders with sky-blue bars per quarter
- Toggle pill switches to line chart — smooth curve appears
- Toggle back to bar — bars reappear
- Claude insight references SORA/interest rate trend (not salary)

**Step 4: Upload invalid xlsx (e.g. 4-column file)**

- Error banner: "No data found — check that your sheet has rank, min and max columns."

**Step 5: TypeScript + lint**

```
npx tsc --noEmit
npm run lint
```

Expected: 0 errors, 0 warnings.

**Step 6: Final test run**

```
npm test
```

Expected: all GREEN.

**Step 7: Final commit**

```bash
git add -A
git commit -m "feat: generic xlsx viewer — timeseries/range detection, context insights, dynamic title"
```
