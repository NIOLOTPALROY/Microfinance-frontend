import { printSheet } from '@/printing/printSheet'
import type { ReportColumn } from '../types'

export default function exportToPdf<Row>(title: string, columns: ReportColumn<Row>[], rows: Row[], reference: string) {
  const content = document.createElement('article')
  const heading = document.createElement('h1')
  heading.textContent = title
  const table = document.createElement('table')
  table.className = 'reports-table'
  const header = table.createTHead().insertRow()
  for (const column of columns) {
    const cell = document.createElement('th')
    cell.textContent = column.label
    header.append(cell)
  }
  const body = table.createTBody()
  for (const row of rows) {
    const line = body.insertRow()
    for (const column of columns) {
      const value = column.getExportValue ? column.getExportValue(row) : column.getValue(row)
      line.insertCell().textContent = typeof value === 'string' || typeof value === 'number' ? String(value) : ''
    }
  }
  content.append(heading, table)
  return printSheet({ title, reference, content })
}
