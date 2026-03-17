import { RankGroup } from './groupRanks'

export type ChartEntry = Record<string, string | number>

export interface BarSeries {
  dataKey: string
  color: string
  label: string
}

// Blue gradient palette for bars
const COLORS = [
  '#BFDBFE', // blue-200 — Grade I Min
  '#3B82F6', // blue-500 — Grade I Max
  '#93C5FD', // blue-300 — Grade II Min
  '#1D4ED8', // blue-700 — Grade II Max
]

export function buildChartData(groups: RankGroup[]): ChartEntry[] {
  return groups.map(group => {
    const entry: ChartEntry = { group: group.label }
    for (const member of group.members) {
      entry[`${member.rank} Min`] = member.min
      entry[`${member.rank} Max`] = member.max
    }
    return entry
  })
}

export function buildBarSeries(groups: RankGroup[]): BarSeries[] {
  const series: BarSeries[] = []
  let colorIdx = 0
  for (const group of groups) {
    for (const member of group.members) {
      series.push({ dataKey: `${member.rank} Min`, color: COLORS[colorIdx % 4], label: `${member.rank} Min` })
      colorIdx++
      series.push({ dataKey: `${member.rank} Max`, color: COLORS[colorIdx % 4], label: `${member.rank} Max` })
      colorIdx++
    }
  }
  return series
}
