import type { ReportColumn } from '../types'

function escapeHtml(value: unknown) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] ?? character)
}

export default function exportToPdf<Row>(title: string, columns: ReportColumn<Row>[], rows: Row[]) {
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    window.print()
    return
  }
  printWindow.opener = null

  const headers = columns.map(column => `<th>${escapeHtml(column.label)}</th>`).join('')
  const body = rows.map(row => `<tr>${columns.map(column => {
    const value = column.getExportValue ? column.getExportValue(row) : column.getValue(row)
    return `<td>${escapeHtml(typeof value === 'string' || typeof value === 'number' ? value : '')}</td>`
  }).join('')}</tr>`).join('')

  printWindow.document.write(`<!doctype html>
    <html><head><title>${escapeHtml(title)} - AM Door To Door Micro Foundation Reports</title>
    <meta charset="utf-8"><style>
      body{font:12px Arial,sans-serif;color:#17345e;padding:24px}
      h1{font-size:20px;margin:0 0 6px}
      p{font-size:10px;color:#718198;margin:0 0 18px}
      table{border-collapse:collapse;width:100%}
      th,td{border:1px solid #dce5f1;padding:8px;text-align:left}
      th{background:#f2f6fb;color:#496381;font-size:9px;text-transform:uppercase}
      td{font-size:10px}
      @media print{body{padding:0}}
    </style></head><body>
    <h1>${escapeHtml(title)}</h1><p>AM Door To Door Micro Foundation · DEMO DATA · ${new Date().toLocaleString('en-IN')}</p>
    <table><thead><tr>${headers}</tr></thead><tbody>${body}</tbody></table>
    <script>window.onload=()=>window.print()</script></body></html>`)
  printWindow.document.close()
}
