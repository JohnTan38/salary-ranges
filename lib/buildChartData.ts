import { RankGroup } from './groupRanks'

export type ChartEntry = Record<string, string | number>

export interface BarSeries {
  dataKey: string
  color: string
  label: string
}

// Blue gradient palette: index 0 = grade I min, 1 = grade I max, 2 = grade II min, 3 = grade II max
const MIN_COLORS = ['#BFDBFE', '#93C5FD'] // blue-200, blue-300 — light for min bars
const MAX_COLORS = ['#3B82F6', '#1D4ED8'] // blue-500, blue-700 — dark for max bars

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
  for (const group of groups) {
    group.members.forEach((member, gradeIdx) => {
      const colorIdx = gradeIdx % 2
      series.push({ dataKey: `${member.rank} Min`, color: MIN_COLORS[colorIdx], label: `${member.rank} Min` })
      series.push({ dataKey: `${member.rank} Max`, color: MAX_COLORS[colorIdx], label: `${member.rank} Max` })
    })
  }
  return series
}
