import { RankGroup } from './groupRanks'

export type ChartEntry = Record<string, string | number>

export interface BarSeries {
  dataKey: string
  color: string
  label: string
}

export interface GroupLegendItem {
  label: string
  colors: [string, string, string, string] // [lightMin, midMin, midMax, darkMax]
}

// 8 color families — one per group; each has 4 shades (lightest → darkest)
const FAMILIES: [string, string, string, string][] = [
  ['#E0F2FE', '#7DD3FC', '#0284C7', '#075985'], // sky    — SNM
  ['#DBEAFE', '#93C5FD', '#2563EB', '#1E3A8A'], // blue   — NM
  ['#CFFAFE', '#67E8F9', '#0891B2', '#164E63'], // cyan   — ANC
  ['#CCFBF1', '#5EEAD4', '#0D9488', '#134E4A'], // teal   — SSN
  ['#D1FAE5', '#6EE7B7', '#059669', '#064E3B'], // emerald— SN
  ['#EDE9FE', '#C4B5FD', '#7C3AED', '#3B0764'], // violet — PEN
  ['#FEF3C7', '#FCD34D', '#D97706', '#92400E'], // amber  — SEN
  ['#FFE4E6', '#FCA5A5', '#E11D48', '#881337'], // rose   — EN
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
  groups.forEach((group, groupIdx) => {
    const family = FAMILIES[groupIdx % FAMILIES.length]
    group.members.forEach((member, memberIdx) => {
      // Grade I (index 0): lightest shade for min, 3rd shade for max
      // Grade II (index 1): 2nd shade for min, 4th (darkest) shade for max
      const minColor = family[memberIdx === 0 ? 0 : 1]
      const maxColor = family[memberIdx === 0 ? 2 : 3]
      series.push({ dataKey: `${member.rank} Min`, color: minColor, label: member.rank })
      series.push({ dataKey: `${member.rank} Max`, color: maxColor, label: member.rank })
    })
  })
  return series
}

export function buildGroupLegend(groups: RankGroup[]): GroupLegendItem[] {
  return groups.map((group, idx) => ({
    label: group.label,
    colors: FAMILIES[idx % FAMILIES.length],
  }))
}
