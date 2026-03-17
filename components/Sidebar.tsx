'use client'
import DropZone from './DropZone'

interface SidebarProps {
  sheetNames: string[]
  activeSheet: string
  onSheetChange: (name: string) => void
  onFile: (buffer: ArrayBuffer) => void
  uploadError?: string
}

export default function Sidebar({ sheetNames, activeSheet, onSheetChange, onFile, uploadError }: SidebarProps) {
  return (
    <aside className="w-64 shrink-0 flex flex-col gap-6 bg-blue-50 border-r border-blue-100 p-5 min-h-screen">
      {/* Upload */}
      <div>
        <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-2">Upload Data</p>
        <DropZone onFile={onFile} />
        {uploadError && (
          <p className="mt-2 text-xs text-red-500 bg-red-50 border border-red-200 rounded-lg px-3 py-2 leading-snug">
            ⚠ {uploadError}
          </p>
        )}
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
    </aside>
  )
}
