import { groupRanks, RankRow, RankGroup } from '@/lib/groupRanks'

const nursingRows: RankRow[] = [
  { rank: 'SNM', min: 6820, max: 11680 },
  { rank: 'NM I', min: 5830, max: 9980 },
  { rank: 'NM II', min: 5020, max: 8610 },
  { rank: 'ANC', min: 4620, max: 7920 },
  { rank: 'SSN I', min: 4230, max: 7440 },
  { rank: 'SSN II', min: 3620, max: 6360 },
  { rank: 'PEN', min: 2970, max: 5130 },
]

describe('groupRanks', () => {
  it('groups I/II pairs into a single cluster', () => {
    const result = groupRanks(nursingRows)
    const nm = result.find(g => g.label === 'NM')
    expect(nm).toBeDefined()
    expect(nm!.members).toHaveLength(2)
    expect(nm!.members[0].rank).toBe('NM I')
    expect(nm!.members[1].rank).toBe('NM II')
  })

  it('keeps standalone ranks as single-member groups', () => {
    const result = groupRanks(nursingRows)
    const snm = result.find(g => g.label === 'SNM')
    expect(snm).toBeDefined()
    expect(snm!.members).toHaveLength(1)
  })

  it('preserves sheet order', () => {
    const result = groupRanks(nursingRows)
    const labels = result.map(g => g.label)
    expect(labels).toEqual(['SNM', 'NM', 'ANC', 'SSN', 'PEN'])
  })

  it('handles empty input', () => {
    expect(groupRanks([])).toEqual([])
  })
})
