import type { RDFrequency, RDInstallment } from '../types'

export function getLocalDateInputValue(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function isValidRDDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

export function addMonthsToDate(value: string, months: number) {
  const [year, month, day] = value.split('-').map(Number)
  const targetMonth = month - 1 + months
  const targetYear = year + Math.floor(targetMonth / 12)
  const normalizedMonth = ((targetMonth % 12) + 12) % 12
  const lastDay = new Date(targetYear, normalizedMonth + 1, 0).getDate()
  return `${targetYear}-${String(normalizedMonth + 1).padStart(2, '0')}-${String(Math.min(day, lastDay)).padStart(2, '0')}`
}

export function addFrequencyPeriods(value: string, periods: number, frequency: RDFrequency) {
  switch (frequency) {
    case 'Daily': {
      const [year, month, day] = value.split('-').map(Number)
      const date = new Date(year, month - 1, day + periods)
      return getLocalDateInputValue(date)
    }
    case 'Weekly': {
      const [year, month, day] = value.split('-').map(Number)
      const date = new Date(year, month - 1, day + periods * 7)
      return getLocalDateInputValue(date)
    }
    case 'Monthly':
      return addMonthsToDate(value, periods)
    case 'Yearly':
      return addMonthsToDate(value, periods * 12)
  }
}

export function calculateRDMaturity(
  installmentAmount: number,
  annualRate: number,
  periods: number,
  frequency: RDFrequency,
  startDate: string,
) {
  const safeInstallment = Math.max(0, installmentAmount)
  const safePeriods = Math.max(0, Math.floor(periods))
  const quarterlyRate = Math.max(0, annualRate) / 400
  const maturityDate = addFrequencyPeriods(startDate, safePeriods, frequency)
  const maturityAmount = Array.from({ length: safePeriods }, (_, index) => {
    const depositDate = addFrequencyPeriods(startDate, index, frequency)
    const daysInvested = Math.max(0, getDaysUntil(maturityDate, depositDate))
    return safeInstallment * Math.pow(1 + quarterlyRate, daysInvested / 91.25)
  }).reduce((total, deposit) => total + deposit, 0)
  const totalDeposited = safeInstallment * safePeriods
  return {
    totalDeposited,
    maturityAmount,
    interestEarned: Math.max(0, maturityAmount - totalDeposited),
  }
}

export function getRDInstallmentSchedule(
  startDate: string,
  tenurePeriods: number,
  installmentAmount: number,
  frequency: RDFrequency,
  paidInstallments = 0,
  today = getLocalDateInputValue(),
  gracePeriodDays = 0,
): RDInstallment[] {
  return Array.from({ length: Math.max(0, Math.floor(tenurePeriods)) }, (_, index) => {
    const dueDate = addFrequencyPeriods(startDate, index, frequency)
    const isPaid = index < paidInstallments
    const daysPastDue = Math.max(0, -getDaysUntil(dueDate, today))
    const status = isPaid
      ? dueDate === today ? 'Today, collected' : 'Collected'
      : daysPastDue > gracePeriodDays ? 'Overdue' : 'Due'
    return {
      number: index + 1,
      dueDate,
      amount: installmentAmount,
      status,
    }
  })
}

export function formatRDDate(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function getDaysUntil(value: string, today = getLocalDateInputValue()) {
  const [year, month, day] = value.split('-').map(Number)
  const [todayYear, todayMonth, todayDay] = today.split('-').map(Number)
  const target = Date.UTC(year, month - 1, day)
  const current = Date.UTC(todayYear, todayMonth - 1, todayDay)
  return Math.round((target - current) / 86_400_000)
}
