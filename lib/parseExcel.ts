import * as XLSX from 'xlsx'
import { RankRow } from './groupRanks'

export type SheetMode = 'range' | 'timeseries'

export interface TimeSeriesRow {
  label: string
  value: number
}

export type SheetEntry =
  | { mode: 'range'; rows: RankRow[] }
  | { mode: 'timeseries'; rows: TimeSeriesRow[] }

export type SheetData = Record<string, SheetEntry>

export function parseExcelBuffer(buffer: ArrayBuffer): SheetData {
  const wb = XLSX.read(buffer)
  const result: SheetData = {}

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName]
    const all = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1 }) as unknown[][]
    const dataRows = all.slice(1).filter(
      (row): row is unknown[] =>
        Array.isArray(row) && row.length > 0 && typeof row[0] === 'string' && (row[0] as string).trim() !== ''
    )
    if (dataRows.length === 0) continue

    const first = dataRows[0]

    if (
      first.length === 3 &&
      typeof first[1] === 'number' &&
      typeof first[2] === 'number'
    ) {
      // range mode: [rank, min, max]
      result[sheetName] = {
        mode: 'range',
        rows: dataRows.map(r => ({
          rank: String(r[0]).trim(),
          min: Number(r[1]),
          max: Number(r[2]),
        })),
      }
    } else if (
      first.length === 2 &&
      typeof first[1] === 'number'
    ) {
      // timeseries mode: [label, value]
      result[sheetName] = {
        mode: 'timeseries',
        rows: dataRows.map(r => ({
          label: String(r[0]).trim(),
          value: Number(r[1]),
        })),
      }
    }
    // else: unrecognised shape — skip sheet
  }

  return result
}
