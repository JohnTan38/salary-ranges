export interface RankRow {
  rank: string
  min: number
  max: number
}

export interface RankGroup {
  label: string       // e.g. "NM", "SNM"
  members: RankRow[]  // 1 or 2 members
}

export function groupRanks(rows: RankRow[]): RankGroup[] {
  const groups: RankGroup[] = []
  const seen = new Set<string>()

  for (const row of rows) {
    if (seen.has(row.rank)) continue

    const gradeIMatch = row.rank.match(/^(.+)\s+I$/)
    if (gradeIMatch) {
      const base = gradeIMatch[1]
      const gradeII = rows.find(r => r.rank === `${base} II`)
      seen.add(row.rank)
      if (gradeII) {
        seen.add(gradeII.rank)
        groups.push({ label: base, members: [row, gradeII] })
      } else {
        groups.push({ label: row.rank, members: [row] })
      }
    } else if (!row.rank.match(/^(.+)\s+II$/)) {
      seen.add(row.rank)
      groups.push({ label: row.rank, members: [row] })
    }
  }

  return groups
}
