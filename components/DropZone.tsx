'use client'
import { useCallback } from 'react'
import { useDropzone, FileRejection } from 'react-dropzone'

interface DropZoneProps {
  onFile: (buffer: ArrayBuffer, fileName: string) => void
  onReject: (reason: string) => void
}

export default function DropZone({ onFile, onReject }: DropZoneProps) {
  const onDrop = useCallback((accepted: File[], rejected: FileRejection[]) => {
    if (rejected.length > 0) {
      const msg = rejected[0].errors[0]?.message ?? 'File rejected'
      onReject(`File rejected — ${msg}. Please select a .xlsx file.`)
      return
    }
    const file = accepted[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = e => {
      const result = e.target?.result
      if (result instanceof ArrayBuffer) onFile(result, file.name)
    }
    reader.onerror = () => onReject('Could not read the file. Please try again.')
    reader.readAsArrayBuffer(file)
  }, [onFile, onReject])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    // Use extension-only validation via validator — immune to MIME type
    // misreporting that occurs on Windows/Edge (where .xlsx may be reported
    // as empty string, application/octet-stream, or application/zip).
    validator: file => {
      if (!file.name.toLowerCase().endsWith('.xlsx')) {
        return { code: 'wrong-ext', message: 'Only .xlsx files are supported' }
      }
      return null
    },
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
