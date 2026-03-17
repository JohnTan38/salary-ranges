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
