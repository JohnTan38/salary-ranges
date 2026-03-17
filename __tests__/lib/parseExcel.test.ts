import { parseExcelBuffer, SheetData } from '@/lib/parseExcel'
import * as XLSX from 'xlsx'

function makeBuffer(sheets: Record<string, (string | number)[][]>): ArrayBuffer {
  const wb = XLSX.utils.book_new()
  for (const [name, data] of Object.entries(sheets)) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(data), name)
  }
  const raw = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
  return raw as ArrayBuffer
}

describe('parseExcelBuffer', () => {
  it('returns all sheet names', () => {
    const buf = makeBuffer({
      Nursing: [['', 'Minimum', 'Maximum'], ['SNM', 6820, 11680]],
      Doctors: [['', 'Minimum', 'Maximum'], ['MD I', 10000, 20000]],
    })
    const result = parseExcelBuffer(buf)
    expect(Object.keys(result)).toEqual(['Nursing', 'Doctors'])
  })

  it('parses rows correctly', () => {
    const buf = makeBuffer({
      Nursing: [
        ['', 'Minimum', 'Maximum'],
        ['SNM', 6820, 11680],
        ['NM I', 5830, 9980],
      ],
    })
    const result = parseExcelBuffer(buf)
    expect(result['Nursing']).toEqual([
      { rank: 'SNM', min: 6820, max: 11680 },
      { rank: 'NM I', min: 5830, max: 9980 },
    ])
  })

  it('skips rows with missing rank', () => {
    const buf = makeBuffer({
      Nursing: [
        ['', 'Minimum', 'Maximum'],
        ['SNM', 6820, 11680],
        ['', 0, 0],
      ],
    })
    const result = parseExcelBuffer(buf)
    expect(result['Nursing']).toHaveLength(1)
  })
})
