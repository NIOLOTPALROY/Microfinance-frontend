import type { ExpenseMoney } from '../types'

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
})

export function formatExpenseMoney(value: ExpenseMoney | number) {
  const amount = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(amount) ? inrFormatter.format(amount) : '—'
}
