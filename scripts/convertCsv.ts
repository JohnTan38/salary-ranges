import * as XLSX from 'xlsx'
import path from 'path'

const nursingData = [
  ['', 'Minimum', 'Maximum'],
  ['SNM', 6820, 11680],
  ['NM I', 5830, 9980],
  ['NM II', 5020, 8610],
  ['ANC', 4620, 7920],
  ['SSN I', 4230, 7440],
  ['SSN II', 3620, 6360],
  ['SN I', 3010, 5210],
  ['SN II', 2500, 4460],
  ['PEN', 2970, 5130],
  ['SEN I', 2580, 4460],
  ['SEN II', 2230, 3840],
  ['EN I', 2090, 3520],
  ['EN II', 1900, 3260],
]

const wb = XLSX.utils.book_new()
const ws = XLSX.utils.aoa_to_sheet(nursingData)
XLSX.utils.book_append_sheet(wb, ws, 'Nursing')
XLSX.writeFile(wb, path.join(process.cwd(), 'public', 'salary-ranges.xlsx'))
console.log('✓ public/salary-ranges.xlsx created')
