import type { CompanyMoney } from '../types'

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
})

export function formatCompanyMoney(value: CompanyMoney | number) {
  const amount = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(amount) ? inrFormatter.format(amount) : '—'
}
