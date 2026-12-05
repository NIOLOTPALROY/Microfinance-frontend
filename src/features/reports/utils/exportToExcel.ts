import type { ReportColumn } from '../types'

function escapeCsvCell(value: unknown) {
  const stringValue = String(value ?? '')
  return `"${stringValue.replaceAll('"', '""')}"`
}

export default function exportToExcel<Row>(filename: string, columns: ReportColumn<Row>[], rows: Row[]) {
  const header = columns.map(column => escapeCsvCell(column.label)).join(',')
  const body = rows.map(row => columns.map(column => {
    const value = column.getExportValue ? column.getExportValue(row) : column.getValue(row)
    return escapeCsvCell(typeof value === 'string' || typeof value === 'number' ? value : '')
  }).join(','))
  const csv = `\uFEFF${[header, ...body].join('\r\n')}`
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${filename}.csv`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}
