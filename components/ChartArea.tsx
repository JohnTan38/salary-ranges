'use client'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from 'recharts'
import { ChartEntry, BarSeries, GroupLegendItem } from '@/lib/buildChartData'

interface ChartAreaProps {
  sheetName: string
  data: ChartEntry[]
  series: BarSeries[]
  groupLegend: GroupLegendItem[]
}

function formatSGD(value: number) {
  return `S$${value.toLocaleString()}`
}

function GroupLegend({ groups }: { groups: GroupLegendItem[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4 px-2">
      {groups.map(g => (
        <div key={g.label} className="flex items-center gap-1.5">
          <div className="flex gap-px">
            <div className="w-4 h-4 rounded-l" style={{ background: g.colors[0] }} />
            <div className="w-4 h-4" style={{ background: g.colors[1] }} />
            <div className="w-4 h-4" style={{ background: g.colors[2] }} />
            <div className="w-4 h-4 rounded-r" style={{ background: g.colors[3] }} />
          </div>
          <span className="text-xs font-semibold text-blue-700">{g.label}</span>
        </div>
      ))}
      <div className="w-full flex items-center gap-4 mt-1 text-xs text-blue-400">
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded bg-blue-100 border border-blue-200" />
          Light shades = Min salary
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded bg-blue-600" />
          Dark shades = Max salary
        </span>
      </div>
    </div>
  )
}

export default function ChartArea({ sheetName, data, series, groupLegend }: ChartAreaProps) {
  if (data.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-blue-200 text-lg font-light">
        Upload an Excel file to visualise salary ranges
      </div>
    )
  }

  const words = sheetName.split(' ')
  const title = words.map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') + ' Salary Ranges'

  return (
    <div className="flex-1 flex flex-col gap-2 p-8 pb-4">
      <h2 className="text-2xl font-bold text-blue-800 tracking-tight">{title}</h2>
      <p className="text-sm text-blue-400 -mt-1">Monthly salary in Singapore Dollar (S$)</p>

      <ResponsiveContainer width="100%" height={400}>
        <BarChart
          data={data}
          margin={{ top: 12, right: 24, left: 10, bottom: 8 }}
          barCategoryGap="18%"
          barGap={1}
          barSize={26}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#DBEAFE" vertical={false} />
          <XAxis
            dataKey="group"
            tick={{ fill: '#1E40AF', fontSize: 12, fontWeight: 700 }}
            axisLine={{ stroke: '#BFDBFE' }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={formatSGD}
            tick={{ fill: '#6B7280', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={86}
          />
          <Tooltip
            formatter={(value: unknown) => [formatSGD(value as number)]}
            contentStyle={{
              borderRadius: '0.75rem',
              border: '1px solid #BFDBFE',
              boxShadow: '0 4px 12px -2px rgb(0 0 0 / 0.12)',
              fontSize: '12px',
            }}
          />
          {series.map(s => (
            <Bar
              key={s.dataKey}
              dataKey={s.dataKey}
              name={s.label}
              fill={s.color}
              radius={[4, 4, 0, 0] as [number, number, number, number]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>

      <GroupLegend groups={groupLegend} />
    </div>
  )
}
