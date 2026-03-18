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
