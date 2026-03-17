import * as XLSX from 'xlsx'
import { RankRow } from './groupRanks'

export type SheetData = Record<string, RankRow[]>

export function parseExcelBuffer(buffer: ArrayBuffer): SheetData {
  const wb = XLSX.read(buffer)
  const result: SheetData = {}

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName]
    const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1 }) as unknown[][]

    // First row is header; subsequent rows are [rank, min, max]
    const dataRows = rows.slice(1).filter(
      (row): row is [string, number, number] =>
        Array.isArray(row) && typeof row[0] === 'string' && row[0].trim() !== ''
    )

    result[sheetName] = dataRows.map(([rank, min, max]) => ({
      rank: String(rank).trim(),
      min: Number(min),
      max: Number(max),
    }))
  }

  return result
}
