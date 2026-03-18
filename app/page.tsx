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
