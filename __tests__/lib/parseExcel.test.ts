import { parseExcelBuffer, SheetData } from '@/lib/parseExcel'
import * as XLSX from 'xlsx'

function makeBuffer(sheets: Record<string, (string | number | null)[][]>): ArrayBuffer {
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
    expect(result['Nursing'].rows).toEqual([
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
    expect(result['Nursing'].rows).toHaveLength(1)
  })

  it('detects timeseries mode for 2-column sheets', () => {
    const buf = makeBuffer({
      '3m': [
        [null, '3 month'],
        ['Q3 2024', 3.6],
        ['Q4 2024', 3.35],
      ],
    })
    const result = parseExcelBuffer(buf)
    expect(result['3m'].mode).toBe('timeseries')
  })

  it('parses timeseries rows correctly', () => {
    const buf = makeBuffer({
      '3m': [
        [null, '3 month'],
        ['Q3 2024', 3.6],
        ['Q4 2024', 3.35],
      ],
    })
    const result = parseExcelBuffer(buf)
    if (result['3m'].mode !== 'timeseries') throw new Error('wrong mode')
    expect(result['3m'].rows).toEqual([
      { label: 'Q3 2024', value: 3.6 },
      { label: 'Q4 2024', value: 3.35 },
    ])
  })

  it('detects range mode for 3-column sheets', () => {
    const buf = makeBuffer({
      Nursing: [['', 'Minimum', 'Maximum'], ['SNM', 6820, 11680]],
    })
    const result = parseExcelBuffer(buf)
    expect(result['Nursing'].mode).toBe('range')
  })

  it('skips sheets with unrecognised column shape', () => {
    const buf = makeBuffer({
      Weird: [['A', 'B'], ['x', 'not-a-number']],  // first[1] is string, not number
    })
    const result = parseExcelBuffer(buf)
    expect(Object.keys(result)).toHaveLength(0)
  })
})
