# Salary Ranges Dashboard Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a Next.js 14 interactive salary ranges dashboard with Excel upload, clustered bar charts, and Claude AI insights for National University Health System.

**Architecture:** Next.js 14 App Router with TypeScript; client-side Excel parsing via `xlsx`; Recharts clustered bar charts; server-side Anthropic streaming via `/api/insights` route; Tailwind CSS for styling.

**Tech Stack:** Next.js 14, TypeScript, Tailwind CSS, xlsx, recharts, react-dropzone, @anthropic-ai/sdk, Jest, React Testing Library

---

## Task 1: Scaffold Next.js Project

**Files:**
- Create: `package.json`, `tsconfig.json`, `tailwind.config.ts`, `next.config.ts`, `.env.local`, `.gitignore`

**Step 1: Initialise Next.js app**

Run from `C:/Users/admin/salary-ranges`:
```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*"
```
When prompted, accept all defaults.

**Step 2: Install additional dependencies**

```bash
npm install xlsx recharts react-dropzone @anthropic-ai/sdk
npm install -D jest jest-environment-jsdom @testing-library/react @testing-library/jest-dom @types/jest ts-jest
```

**Step 3: Configure Jest**

Create `jest.config.ts`:
```typescript
import type { Config } from 'jest'

const config: Config = {
  testEnvironment: 'jsdom',
  transform: { '^.+\\.tsx?$': 'ts-jest' },
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/$1' },
  setupFilesAfterFramework: ['<rootDir>/jest.setup.ts'],
}
export default config
```

Create `jest.setup.ts`:
```typescript
import '@testing-library/jest-dom'
```

Add to `package.json` scripts:
```json
"test": "jest",
"test:watch": "jest --watch"
```

**Step 4: Create `.env.local`**

```
ANTHROPIC_API_KEY=sk-ant-<your-key-here>
```

**Step 5: Commit**
```bash
git init
git add .
git commit -m "feat: scaffold Next.js 14 project with dependencies"
```

---

## Task 2: Convert CSV to XLSX Seed File

**Files:**
- Create: `scripts/convertCsv.ts`
- Output: `public/salary-ranges.xlsx`

**Step 1: Create conversion script**

Create `scripts/convertCsv.ts`:
```typescript
import * as XLSX from 'xlsx'
import path from 'path'

const nursingData = [
  ['', 'Minimum', 'Maximum'],
  ['SNM', 6820, 11680],
  ['NM I', 5830, 9980],
  ['NM II', 5020, 8610],
  ['ANC', 4620, 7920],
  ['SSN I', 4230, 7440],
  ['SSN II', 3620, 6360],
  ['SN I', 3010, 5210],
  ['SN II', 2500, 4460],
  ['PEN', 2970, 5130],
  ['SEN I', 2580, 4460],
  ['SEN II', 2230, 3840],
  ['EN I', 2090, 3520],
  ['EN II', 1900, 3260],
]

const wb = XLSX.utils.book_new()
const ws = XLSX.utils.aoa_to_sheet(nursingData)
XLSX.utils.book_append_sheet(wb, ws, 'Nursing')
XLSX.writeFile(wb, path.join(process.cwd(), 'public', 'salary-ranges.xlsx'))
console.log('✓ public/salary-ranges.xlsx created')
```

**Step 2: Run the script**
```bash
npx ts-node --project tsconfig.json scripts/convertCsv.ts
```

Expected output: `✓ public/salary-ranges.xlsx created`

**Step 3: Commit**
```bash
git add scripts/convertCsv.ts public/salary-ranges.xlsx
git commit -m "feat: add seed xlsx file with Nursing sheet"
```

---

## Task 3: Implement groupRanks Utility (TDD)

**Files:**
- Create: `lib/groupRanks.ts`
- Test: `__tests__/lib/groupRanks.test.ts`

**Step 1: Write failing tests**

Create `__tests__/lib/groupRanks.test.ts`:
```typescript
import { groupRanks, RankRow, RankGroup } from '@/lib/groupRanks'

const nursingRows: RankRow[] = [
  { rank: 'SNM', min: 6820, max: 11680 },
  { rank: 'NM I', min: 5830, max: 9980 },
  { rank: 'NM II', min: 5020, max: 8610 },
  { rank: 'ANC', min: 4620, max: 7920 },
  { rank: 'SSN I', min: 4230, max: 7440 },
  { rank: 'SSN II', min: 3620, max: 6360 },
  { rank: 'PEN', min: 2970, max: 5130 },
]

describe('groupRanks', () => {
  it('groups I/II pairs into a single cluster', () => {
    const result = groupRanks(nursingRows)
    const nm = result.find(g => g.label === 'NM')
    expect(nm).toBeDefined()
    expect(nm!.members).toHaveLength(2)
    expect(nm!.members[0].rank).toBe('NM I')
    expect(nm!.members[1].rank).toBe('NM II')
  })

  it('keeps standalone ranks as single-member groups', () => {
    const result = groupRanks(nursingRows)
    const snm = result.find(g => g.label === 'SNM')
    expect(snm).toBeDefined()
    expect(snm!.members).toHaveLength(1)
  })

  it('preserves sheet order', () => {
    const result = groupRanks(nursingRows)
    const labels = result.map(g => g.label)
    expect(labels).toEqual(['SNM', 'NM', 'ANC', 'SSN', 'PEN'])
  })

  it('handles empty input', () => {
    expect(groupRanks([])).toEqual([])
  })
})
```

**Step 2: Run tests to verify they fail**
```bash
npm test -- --testPathPattern=groupRanks
```
Expected: FAIL — `Cannot find module '@/lib/groupRanks'`

**Step 3: Implement groupRanks**

Create `lib/groupRanks.ts`:
```typescript
export interface RankRow {
  rank: string
  min: number
  max: number
}

export interface RankGroup {
  label: string       // e.g. "NM", "SNM"
  members: RankRow[]  // 1 or 2 members
}

export function groupRanks(rows: RankRow[]): RankGroup[] {
  const groups: RankGroup[] = []
  const seen = new Set<string>()

  for (const row of rows) {
    if (seen.has(row.rank)) continue

    const gradeIMatch = row.rank.match(/^(.+)\s+I$/)
    if (gradeIMatch) {
      const base = gradeIMatch[1]
      const gradeII = rows.find(r => r.rank === `${base} II`)
      seen.add(row.rank)
      if (gradeII) {
        seen.add(gradeII.rank)
        groups.push({ label: base, members: [row, gradeII] })
      } else {
        groups.push({ label: row.rank, members: [row] })
      }
    } else if (!row.rank.match(/^(.+)\s+II$/)) {
      seen.add(row.rank)
      groups.push({ label: row.rank, members: [row] })
    }
  }

  return groups
}
```

**Step 4: Run tests to verify they pass**
```bash
npm test -- --testPathPattern=groupRanks
```
Expected: PASS (4 tests)

**Step 5: Commit**
```bash
git add lib/groupRanks.ts __tests__/lib/groupRanks.test.ts
git commit -m "feat: add groupRanks utility with tests"
```

---

## Task 4: Implement parseExcel Utility (TDD)

**Files:**
- Create: `lib/parseExcel.ts`
- Test: `__tests__/lib/parseExcel.test.ts`

**Step 1: Write failing tests**

Create `__tests__/lib/parseExcel.test.ts`:
```typescript
import { parseExcelBuffer, SheetData } from '@/lib/parseExcel'
import * as XLSX from 'xlsx'

function makeBuffer(sheets: Record<string, (string | number)[][]>): ArrayBuffer {
  const wb = XLSX.utils.book_new()
  for (const [name, data] of Object.entries(sheets)) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(data), name)
  }
  const raw = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
  return raw.buffer as ArrayBuffer
}

describe('parseExcelBuffer', () => {
  it('returns all sheet names', () => {
    const buf = makeBuffer({
      Nursing: [['', 'Minimum', 'Maximum'], ['SNM', 6820, 11680]],
      Doctors: [['', 'Minimum', 'Maximum'], ['MD I', 10000, 20000]],
    })
    const result = parseExcelBuffer(buf)
    expect(Object.keys(result)).toEqual(['Nursing', 'Doctors'])
  })

  it('parses rows correctly', () => {
    const buf = makeBuffer({
      Nursing: [
        ['', 'Minimum', 'Maximum'],
        ['SNM', 6820, 11680],
        ['NM I', 5830, 9980],
      ],
    })
    const result = parseExcelBuffer(buf)
    expect(result['Nursing']).toEqual([
      { rank: 'SNM', min: 6820, max: 11680 },
      { rank: 'NM I', min: 5830, max: 9980 },
    ])
  })

  it('skips rows with missing rank', () => {
    const buf = makeBuffer({
      Nursing: [
        ['', 'Minimum', 'Maximum'],
        ['SNM', 6820, 11680],
        ['', 0, 0],
      ],
    })
    const result = parseExcelBuffer(buf)
    expect(result['Nursing']).toHaveLength(1)
  })
})
```

**Step 2: Run tests to verify they fail**
```bash
npm test -- --testPathPattern=parseExcel
```
Expected: FAIL

**Step 3: Implement parseExcel**

Create `lib/parseExcel.ts`:
```typescript
import * as XLSX from 'xlsx'
import { RankRow } from './groupRanks'

export type SheetData = Record<string, RankRow[]>

export function parseExcelBuffer(buffer: ArrayBuffer): SheetData {
  const wb = XLSX.read(buffer, { type: 'array' })
  const result: SheetData = {}

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName]
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { header: 1 }) as unknown[][]

    // First row is header; subsequent rows are [rank, min, max]
    const dataRows = rows.slice(1).filter(
      (row): row is [string, number, number] =>
        Array.isArray(row) && typeof row[0] === 'string' && row[0].trim() !== ''
    )

    result[sheetName] = dataRows.map(([rank, min, max]) => ({
      rank: String(rank).trim(),
      min: Number(min),
      max: Number(max),
    }))
  }

  return result
}
```

**Step 4: Run tests to verify they pass**
```bash
npm test -- --testPathPattern=parseExcel
```
Expected: PASS (3 tests)

**Step 5: Commit**
```bash
git add lib/parseExcel.ts __tests__/lib/parseExcel.test.ts
git commit -m "feat: add parseExcel utility with tests"
```

---

## Task 5: Build Recharts Chart Data Transformer

**Files:**
- Create: `lib/buildChartData.ts`
- Test: `__tests__/lib/buildChartData.test.ts`

**Step 1: Write failing tests**

Create `__tests__/lib/buildChartData.test.ts`:
```typescript
import { buildChartData, ChartEntry } from '@/lib/buildChartData'
import { RankGroup } from '@/lib/groupRanks'

const groups: RankGroup[] = [
  { label: 'SNM', members: [{ rank: 'SNM', min: 6820, max: 11680 }] },
  {
    label: 'NM',
    members: [
      { rank: 'NM I', min: 5830, max: 9980 },
      { rank: 'NM II', min: 5020, max: 8610 },
    ],
  },
]

describe('buildChartData', () => {
  it('produces one entry per group', () => {
    const data = buildChartData(groups)
    expect(data).toHaveLength(2)
  })

  it('sets correct keys for standalone rank', () => {
    const data = buildChartData(groups)
    expect(data[0]).toMatchObject({
      group: 'SNM',
      'SNM Min': 6820,
      'SNM Max': 11680,
    })
  })

  it('sets correct keys for paired rank', () => {
    const data = buildChartData(groups)
    expect(data[1]).toMatchObject({
      group: 'NM',
      'NM I Min': 5830,
      'NM I Max': 9980,
      'NM II Min': 5020,
      'NM II Max': 8610,
    })
  })
})
```

**Step 2: Run tests to verify they fail**
```bash
npm test -- --testPathPattern=buildChartData
```

**Step 3: Implement buildChartData**

Create `lib/buildChartData.ts`:
```typescript
import { RankGroup } from './groupRanks'

export type ChartEntry = Record<string, string | number>

export interface BarSeries {
  dataKey: string
  color: string
  label: string
}

// Blue gradient palette for bars
const COLORS = [
  '#BFDBFE', // blue-200 — Grade I Min
  '#3B82F6', // blue-500 — Grade I Max
  '#93C5FD', // blue-300 — Grade II Min
  '#1D4ED8', // blue-700 — Grade II Max
]

export function buildChartData(groups: RankGroup[]): ChartEntry[] {
  return groups.map(group => {
    const entry: ChartEntry = { group: group.label }
    for (const member of group.members) {
      entry[`${member.rank} Min`] = member.min
      entry[`${member.rank} Max`] = member.max
    }
    return entry
  })
}

export function buildBarSeries(groups: RankGroup[]): BarSeries[] {
  const series: BarSeries[] = []
  let colorIdx = 0
  for (const group of groups) {
    for (const member of group.members) {
      series.push({ dataKey: `${member.rank} Min`, color: COLORS[colorIdx % 4], label: `${member.rank} Min` })
      colorIdx++
      series.push({ dataKey: `${member.rank} Max`, color: COLORS[colorIdx % 4], label: `${member.rank} Max` })
      colorIdx++
    }
  }
  return series
}
```

**Step 4: Run tests to verify they pass**
```bash
npm test -- --testPathPattern=buildChartData
```
Expected: PASS (3 tests)

**Step 5: Commit**
```bash
git add lib/buildChartData.ts __tests__/lib/buildChartData.test.ts
git commit -m "feat: add buildChartData utility with tests"
```

---

## Task 6: Build DropZone Component

**Files:**
- Create: `components/DropZone.tsx`

**Step 1: Implement DropZone**

Create `components/DropZone.tsx`:
```tsx
'use client'
import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'

interface DropZoneProps {
  onFile: (buffer: ArrayBuffer) => void
}

export default function DropZone({ onFile }: DropZoneProps) {
  const onDrop = useCallback((accepted: File[]) => {
    const file = accepted[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = e => {
      if (e.target?.result instanceof ArrayBuffer) onFile(e.target.result)
    }
    reader.readAsArrayBuffer(file)
  }, [onFile])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] },
    multiple: false,
  })

  return (
    <div
      {...getRootProps()}
      className={`
        flex flex-col items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed
        cursor-pointer transition-colors text-center text-sm
        ${isDragActive
          ? 'border-blue-500 bg-blue-100 text-blue-700'
          : 'border-blue-300 bg-blue-50 text-blue-500 hover:border-blue-500 hover:bg-blue-100'}
      `}
    >
      <input {...getInputProps()} />
      <svg className="w-8 h-8 opacity-60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
      </svg>
      {isDragActive ? (
        <span>Drop the Excel file here</span>
      ) : (
        <>
          <span className="font-medium">Drop Excel file here</span>
          <span className="text-xs text-blue-400">or click to browse (.xlsx)</span>
        </>
      )}
    </div>
  )
}
```

**Step 2: Commit**
```bash
git add components/DropZone.tsx
git commit -m "feat: add DropZone component with drag-drop xlsx support"
```

---

## Task 7: Build Sidebar Component

**Files:**
- Create: `components/Sidebar.tsx`

**Step 1: Implement Sidebar**

Create `components/Sidebar.tsx`:
```tsx
'use client'
import DropZone from './DropZone'

interface SidebarProps {
  sheetNames: string[]
  activeSheet: string
  onSheetChange: (name: string) => void
  onFile: (buffer: ArrayBuffer) => void
  insight: string
  insightLoading: boolean
  onRegenerateInsight: () => void
}

export default function Sidebar({
  sheetNames, activeSheet, onSheetChange, onFile,
  insight, insightLoading, onRegenerateInsight,
}: SidebarProps) {
  return (
    <aside className="w-72 shrink-0 flex flex-col gap-6 bg-blue-50 border-r border-blue-100 p-5 min-h-screen">
      {/* Upload */}
      <div>
        <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-2">Upload Data</p>
        <DropZone onFile={onFile} />
      </div>

      {/* Tab selector */}
      {sheetNames.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-2">Department Tab</p>
          <select
            value={activeSheet}
            onChange={e => onSheetChange(e.target.value)}
            className="w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-900
              focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
          >
            {sheetNames.map(name => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </div>
      )}

      {/* AI Insights */}
      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest">✦ Claude Insights</p>
          {!insightLoading && insight && (
            <button
              onClick={onRegenerateInsight}
              className="text-xs text-blue-500 hover:text-blue-700 underline"
            >
              Regenerate
            </button>
          )}
        </div>
        <div className="flex-1 rounded-xl bg-white border border-blue-100 p-4 text-sm text-blue-900 leading-relaxed shadow-sm min-h-32">
          {insightLoading ? (
            <div className="space-y-2 animate-pulse">
              {[100, 90, 80, 70].map(w => (
                <div key={w} className="h-3 bg-blue-100 rounded" style={{ width: `${w}%` }} />
              ))}
            </div>
          ) : insight ? (
            <p>{insight}</p>
          ) : (
            <p className="text-blue-300 italic">Upload an Excel file to get AI insights.</p>
          )}
        </div>
      </div>
    </aside>
  )
}
```

**Step 2: Commit**
```bash
git add components/Sidebar.tsx
git commit -m "feat: add Sidebar with tab dropdown and AI insights panel"
```

---

## Task 8: Build ChartArea Component

**Files:**
- Create: `components/ChartArea.tsx`

**Step 1: Implement ChartArea**

Create `components/ChartArea.tsx`:
```tsx
'use client'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, Cell
} from 'recharts'
import { ChartEntry, BarSeries } from '@/lib/buildChartData'

interface ChartAreaProps {
  sheetName: string
  data: ChartEntry[]
  series: BarSeries[]
}

function formatPeso(value: number) {
  return `₱${value.toLocaleString()}`
}

export default function ChartArea({ sheetName, data, series }: ChartAreaProps) {
  if (data.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-blue-200 text-lg font-light">
        Upload an Excel file to visualise salary ranges
      </div>
    )
  }

  const title = sheetName
    ? `${sheetName.charAt(0).toUpperCase() + sheetName.slice(1)} Salary Ranges`
    : 'Salary Ranges'

  return (
    <div className="flex-1 flex flex-col gap-4 p-8">
      <h2 className="text-2xl font-bold text-blue-800 tracking-tight">{title}</h2>
      <p className="text-sm text-blue-400 -mt-3">Monthly salary in Philippine Peso (₱)</p>

      <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height={420}>
          <BarChart data={data} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}
            barCategoryGap="22%" barGap={2}>
            <CartesianGrid strokeDasharray="3 3" stroke="#DBEAFE" vertical={false} />
            <XAxis
              dataKey="group"
              tick={{ fill: '#1E40AF', fontSize: 12, fontWeight: 600 }}
              axisLine={{ stroke: '#BFDBFE' }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={formatPeso}
              tick={{ fill: '#6B7280', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={80}
            />
            <Tooltip
              formatter={(value: number, name: string) => [formatPeso(value), name]}
              contentStyle={{
                borderRadius: '0.75rem',
                border: '1px solid #BFDBFE',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
              }}
            />
            <Legend
              wrapperStyle={{ paddingTop: '16px', fontSize: '12px', color: '#1D4ED8' }}
            />
            {series.map(s => (
              <Bar key={s.dataKey} dataKey={s.dataKey} name={s.label}
                fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={32} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
```

**Step 2: Commit**
```bash
git add components/ChartArea.tsx
git commit -m "feat: add ChartArea component with Recharts clustered bar chart"
```

---

## Task 9: Build Claude AI API Route

**Files:**
- Create: `app/api/insights/route.ts`

**Step 1: Implement the streaming API route**

Create `app/api/insights/route.ts`:
```typescript
import Anthropic from '@anthropic-ai/sdk'
import { NextRequest } from 'next/server'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(req: NextRequest) {
  const { sheetName, data } = await req.json()

  const tableText = data
    .map((r: { rank: string; min: number; max: number }) =>
      `  ${r.rank}: Min ₱${r.min.toLocaleString()} / Max ₱${r.max.toLocaleString()}`
    )
    .join('\n')

  const stream = await client.messages.stream({
    model: 'claude-sonnet-4-6',
    max_tokens: 300,
    messages: [
      {
        role: 'user',
        content: `You are an HR compensation analyst at National University Health System (NUHS).
Analyze the following ${sheetName} department salary ranges and provide 3–5 sentences of professional business insight.
Cover: overall salary spread, notable grade differentials between Grade I and Grade II roles, the highest and lowest paid positions, and one actionable recommendation.
Be concise, data-driven, and professional. Do not use bullet points — write in paragraph form.

Salary data:
${tableText}`,
      },
    ],
  })

  const readable = new ReadableStream({
    async start(controller) {
      for await (const event of stream) {
        if (
          event.type === 'content_block_delta' &&
          event.delta.type === 'text_delta'
        ) {
          controller.enqueue(new TextEncoder().encode(event.delta.text))
        }
      }
      controller.close()
    },
  })

  return new Response(readable, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
```

**Step 2: Commit**
```bash
git add app/api/insights/route.ts
git commit -m "feat: add Claude streaming API route for salary insights"
```

---

## Task 10: Wire Up Main Page

**Files:**
- Modify: `app/page.tsx`
- Modify: `app/layout.tsx`

**Step 1: Implement layout**

Replace `app/layout.tsx`:
```tsx
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'NUHS Salary Ranges',
  description: 'National University Health System — Salary Ranges Dashboard',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-[#F8FAFF] text-blue-900`}>{children}</body>
    </html>
  )
}
```

**Step 2: Implement main page**

Replace `app/page.tsx`:
```tsx
'use client'
import { useState, useCallback, useEffect } from 'react'
import Sidebar from '@/components/Sidebar'
import ChartArea from '@/components/ChartArea'
import { parseExcelBuffer, SheetData } from '@/lib/parseExcel'
import { groupRanks } from '@/lib/groupRanks'
import { buildChartData, buildBarSeries, ChartEntry, BarSeries } from '@/lib/buildChartData'

export default function Home() {
  const [sheetData, setSheetData] = useState<SheetData>({})
  const [activeSheet, setActiveSheet] = useState<string>('')
  const [chartData, setChartData] = useState<ChartEntry[]>([])
  const [barSeries, setBarSeries] = useState<BarSeries[]>([])
  const [insight, setInsight] = useState('')
  const [insightLoading, setInsightLoading] = useState(false)

  const handleFile = useCallback((buffer: ArrayBuffer) => {
    const parsed = parseExcelBuffer(buffer)
    setSheetData(parsed)
    const first = Object.keys(parsed)[0] ?? ''
    setActiveSheet(first)
  }, [])

  const fetchInsight = useCallback(async (sheet: string, data: SheetData) => {
    if (!sheet || !data[sheet]) return
    setInsight('')
    setInsightLoading(true)
    try {
      const res = await fetch('/api/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sheetName: sheet, data: data[sheet] }),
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
    } finally {
      setInsightLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!activeSheet || !sheetData[activeSheet]) return
    const rows = sheetData[activeSheet]
    const groups = groupRanks(rows)
    setChartData(buildChartData(groups))
    setBarSeries(buildBarSeries(groups))
    fetchInsight(activeSheet, sheetData)
  }, [activeSheet, sheetData, fetchInsight])

  // Load default seed file on first render
  useEffect(() => {
    fetch('/salary-ranges.xlsx')
      .then(r => r.arrayBuffer())
      .then(handleFile)
      .catch(() => {/* no seed file — user uploads manually */})
  }, [handleFile])

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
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

      {/* Body */}
      <div className="flex flex-1">
        <Sidebar
          sheetNames={Object.keys(sheetData)}
          activeSheet={activeSheet}
          onSheetChange={setActiveSheet}
          onFile={handleFile}
          insight={insight}
          insightLoading={insightLoading}
          onRegenerateInsight={() => fetchInsight(activeSheet, sheetData)}
        />
        <ChartArea
          sheetName={activeSheet}
          data={chartData}
          series={barSeries}
        />
      </div>
    </div>
  )
}
```

**Step 3: Commit**
```bash
git add app/page.tsx app/layout.tsx
git commit -m "feat: wire up main page with sidebar, chart, and AI insights"
```

---

## Task 11: Final Polish & Smoke Test

**Step 1: Run dev server**
```bash
npm run dev
```
Open `http://localhost:3000`

**Step 2: Verify checklist**
- [ ] Seed XLSX loads automatically on page open
- [ ] Nursing chart renders with correct clustered groups (SNM, NM, ANC, SSN, SN, PEN, SEN, EN)
- [ ] NM group shows 4 bars (NM I Min, NM I Max, NM II Min, NM II Max)
- [ ] Claude insight streams in sidebar
- [ ] "Regenerate" button triggers new insight
- [ ] Drag-drop a custom .xlsx file — sheets populate dropdown
- [ ] Switching tabs updates chart title and insight
- [ ] Tooltip shows ₱ formatted salaries
- [ ] Header gradient visible
- [ ] No console errors

**Step 3: Run all tests**
```bash
npm test
```
Expected: All tests PASS

**Step 4: Final commit**
```bash
git add -A
git commit -m "feat: complete NUHS salary ranges dashboard with Claude AI"
```

---

## Environment Variables

`.env.local` (never commit this file):
```
ANTHROPIC_API_KEY=sk-ant-<your-key>
```

## Running Locally

```bash
npm run dev     # http://localhost:3000
npm test        # run all unit tests
npm run build   # production build check
```
