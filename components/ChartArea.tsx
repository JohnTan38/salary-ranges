'use client'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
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
              formatter={(value: unknown) => [formatPeso(value as number), '']}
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
                fill={s.color} radius={[4, 4, 0, 0] as [number, number, number, number]} maxBarSize={32} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
