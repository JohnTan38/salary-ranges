import { buildChartData, ChartEntry } from '@/lib/buildChartData'
import { RankGroup } from '@/lib/groupRanks'

const groups: RankGroup[] = [
  { label: 'SNM', members: [{ rank: 'SNM', min: 6820, max: 11680 }] },
  {
    label: 'NM',
    members: [
      { rank: 'NM I', min: 5830, max: 9980 },
      { rank: 'NM II', min: 5020, max: 8610 },
    ],
  },
]

describe('buildChartData', () => {
  it('produces one entry per group', () => {
    const data = buildChartData(groups)
    expect(data).toHaveLength(2)
  })

  it('sets correct keys for standalone rank', () => {
    const data = buildChartData(groups)
    expect(data[0]).toMatchObject({
      group: 'SNM',
      'SNM Min': 6820,
      'SNM Max': 11680,
    })
  })

  it('sets correct keys for paired rank', () => {
    const data = buildChartData(groups)
    expect(data[1]).toMatchObject({
      group: 'NM',
      'NM I Min': 5830,
      'NM I Max': 9980,
      'NM II Min': 5020,
      'NM II Max': 8610,
    })
  })
})
