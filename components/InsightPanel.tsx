'use client'

interface InsightPanelProps {
  insight: string
  insightLoading: boolean
  onRegenerate: () => void
}

export default function InsightPanel({ insight, insightLoading, onRegenerate }: InsightPanelProps) {
  return (
    <div className="mx-8 mb-8 rounded-2xl border border-blue-100 bg-white shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-6 py-3 bg-gradient-to-r from-blue-50 to-white border-b border-blue-100">
        <div className="flex items-center gap-2">
          <span className="text-blue-500 text-base">✦</span>
          <p className="text-xs font-semibold text-blue-500 uppercase tracking-widest">Claude AI Insights</p>
        </div>
        {!insightLoading && insight && (
          <button
            onClick={onRegenerate}
            className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-700 font-medium transition-colors"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Regenerate
          </button>
        )}
      </div>
      <div className="px-6 py-4 text-sm text-blue-900 leading-relaxed min-h-16">
        {insightLoading ? (
          <div className="space-y-2 animate-pulse">
            {[100, 92, 84, 60].map(w => (
              <div key={w} className="h-3 bg-blue-50 rounded-full" style={{ width: `${w}%` }} />
            ))}
          </div>
        ) : insight ? (
          <p>{insight}</p>
        ) : (
          <p className="text-blue-300 italic">Upload an Excel file to generate AI-powered salary insights.</p>
        )}
      </div>
    </div>
  )
}
