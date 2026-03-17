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
    // Accept all MIME types browsers may report for .xlsx files.
    // On Windows, Excel files are often reported as application/octet-stream or
    // application/zip rather than the official ooxml MIME type, so we allow all
    // common variants to avoid silent rejections.
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls', '.xlsx'],
      'application/octet-stream': ['.xlsx'],
      'application/zip': ['.xlsx'],
      'application/x-zip-compressed': ['.xlsx'],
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
