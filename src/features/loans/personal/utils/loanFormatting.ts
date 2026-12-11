export const formatLoanCurrency = (value: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(value)

export const formatLoanCurrencyDetailed = (value: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
}).format(value)

export function exportLoanCsv(filename: string, rows: Record<string, string | number>[]) {
  if (!rows.length) return

  const headings = Object.keys(rows[0])
  const csv = [
    headings.join(','),
    ...rows.map(row => headings.map(key => `"${String(row[key] ?? '').replaceAll('"', '""')}"`).join(',')),
  ].join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}
