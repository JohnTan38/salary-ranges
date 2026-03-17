'use client'
import DropZone from './DropZone'

interface SidebarProps {
  sheetNames: string[]
  activeSheet: string
  onSheetChange: (name: string) => void
  onFile: (buffer: ArrayBuffer, fileName: string) => void
  onFileReject: (reason: string) => void
  uploadError?: string
  loadedFile?: string
}

export default function Sidebar({
  sheetNames, activeSheet, onSheetChange, onFile, onFileReject, uploadError, loadedFile,
}: SidebarProps) {
  return (
    <aside className="w-64 shrink-0 flex flex-col gap-6 bg-blue-50 border-r border-blue-100 p-5 min-h-screen">
      {/* Upload */}
      <div>
        <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-2">Upload Data</p>
        <DropZone onFile={onFile} onReject={onFileReject} />

        {/* Success banner — shows file name + sheet count */}
        {loadedFile && !uploadError && (
          <div className="mt-2 flex items-start gap-2 text-xs bg-green-50 border border-green-200 rounded-lg px-3 py-2">
            <span className="text-green-500 mt-px shrink-0">✓</span>
            <div className="min-w-0">
              <p className="font-semibold text-green-700 truncate">{loadedFile}</p>
              <p className="text-green-600">
                {sheetNames.length} sheet{sheetNames.length !== 1 ? 's' : ''} loaded
                {sheetNames.length > 0 && `: ${sheetNames.join(', ')}`}
              </p>
            </div>
          </div>
        )}

        {/* Error banner */}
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
