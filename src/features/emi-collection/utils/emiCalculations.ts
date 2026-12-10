import type { RepaymentFrequency } from '../../loans/personal/utils/loanCalculations'

export function toPaise(amount: number): number {
  return Math.round((Number(amount) + Number.EPSILON) * 100)
}

export function fromPaise(amount: number): number {
  return amount / 100
}

export function formatEmiMoney(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0)
}

export function allocatePayment(scheduledAmount: number, outstandingAmount: number, paymentAmount: number) {
  const scheduledPaise = toPaise(scheduledAmount)
  const outstandingPaise = toPaise(outstandingAmount)
  const paymentPaise = toPaise(paymentAmount)
  const appliedPaise = Math.min(paymentPaise, Math.max(0, outstandingPaise))
  const remainingPaise = Math.max(0, outstandingPaise - appliedPaise)
  const advancePaise = Math.max(0, paymentPaise - appliedPaise)
  return {
    appliedAmount: fromPaise(appliedPaise),
    remainingAmount: fromPaise(remainingPaise),
    advanceAmount: fromPaise(advancePaise),
    scheduledAmount: fromPaise(scheduledPaise),
  }
}

function parseDateOnly(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  return date.getUTCFullYear() === Number(match[1])
    && date.getUTCMonth() === Number(match[2]) - 1
    && date.getUTCDate() === Number(match[3])
    ? date
    : null
}

function addUtcDays(date: Date, days: number) {
  const result = new Date(date)
  result.setUTCDate(result.getUTCDate() + days)
  return result
}

function addUtcMonths(date: Date, months: number) {
  const result = new Date(date)
  const originalDay = result.getUTCDate()
  result.setUTCDate(1)
  result.setUTCMonth(result.getUTCMonth() + months)
  const lastDayOfMonth = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate()
  result.setUTCDate(Math.min(originalDay, lastDayOfMonth))
  return result
}

function countFullMonthsBetween(start: Date, end: Date) {
  let months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth()
  while (months > 0 && addUtcMonths(start, months).getTime() > end.getTime()) months -= 1
  return Math.max(0, months)
}

export function calculateOverduePenalty(
  amountPerPeriod: number,
  frequency: RepaymentFrequency,
  dueDate: string,
  asOfDate: string,
  gracePeriod: string,
  customIntervalDays?: number,
) {
  const graceMatch = /^(\d+)\s*days?$/i.exec(gracePeriod.trim())
  const parsedAmount = Number(amountPerPeriod)
  const due = parseDateOnly(dueDate)
  const asOf = parseDateOnly(asOfDate)
  if (!Number.isFinite(parsedAmount) || parsedAmount < 0 || !graceMatch || !due || !asOf) return null
  if (frequency === 'Custom' && (!Number.isInteger(customIntervalDays) || !customIntervalDays || customIntervalDays < 1)) return null

  const graceEnd = addUtcDays(due, Number(graceMatch[1]))
  if (asOf.getTime() <= graceEnd.getTime()) return { periods: 0, amount: 0 }

  let periods: number
  if (frequency === 'Monthly') {
    periods = countFullMonthsBetween(graceEnd, asOf)
  } else {
    const intervalDays = frequency === 'Daily' ? 1
      : frequency === 'Weekly' ? 7
        : frequency === 'Fortnightly' ? 14
          : customIntervalDays ?? 0
    const overdueDays = Math.floor((asOf.getTime() - graceEnd.getTime()) / 86_400_000)
    periods = Math.floor(overdueDays / intervalDays)
  }

  const totalPenalty = parsedAmount * periods
  if (!Number.isFinite(totalPenalty)) return null
  return { periods, amount: fromPaise(toPaise(totalPenalty)) }
}
