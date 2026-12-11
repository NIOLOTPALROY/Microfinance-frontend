export type InterestMethod = 'Flat' | 'Reducing Balance'
export type RepaymentFrequency = 'Daily' | 'Weekly' | 'Fortnightly' | 'Monthly' | 'Custom'

export type LoanRepaymentPeriod = {
  number: number
  date?: string
  principal: number
  interest: number
  instalment: number
  balance: number
}

export function calculateLoan(
  principal: number,
  annualRate: number,
  tenure: number,
  frequency: RepaymentFrequency,
  method: InterestMethod,
  processingFee = 0,
  additionalCharges = 0,
  customIntervalDays?: number,
  firstRepaymentDate?: string,
) {
  const safePrincipal = Math.max(0, principal)
  const safeTenure = Math.max(0, tenure)
  const paymentsPerYear: Record<RepaymentFrequency, number> = {
    Daily: 365,
    Weekly: 52,
    Fortnightly: 26,
    Monthly: 12,
    Custom: Number.isInteger(customIntervalDays) && customIntervalDays! > 0 ? 365 / customIntervalDays! : 12,
  }
  const periods = Math.max(1, Math.round(safeTenure * (paymentsPerYear[frequency] / 12)))
  const periodicRate = annualRate / 100 / paymentsPerYear[frequency]

  const flatTotalInterest = safePrincipal * (annualRate / 100) * (safeTenure / 12)
  let instalment: number
  if (method === 'Flat') {
    instalment = (safePrincipal + flatTotalInterest) / periods
  } else {
    instalment = periodicRate === 0
      ? safePrincipal / periods
      : safePrincipal * periodicRate / (1 - Math.pow(1 + periodicRate, -periods))
  }

  let balance = safePrincipal
  let interestPaid = 0
  const schedule: LoanRepaymentPeriod[] = Array.from({ length: periods }, (_, index) => {
    const lastPeriod = index === periods - 1
    const interest = method === 'Flat'
      ? lastPeriod ? flatTotalInterest - interestPaid : flatTotalInterest / periods
      : Math.max(0, balance * periodicRate)
    const periodPayment = lastPeriod ? balance + interest : Math.min(instalment, balance + interest)
    const principalPaid = Math.min(balance, Math.max(0, periodPayment - interest))
    balance = Math.max(0, balance - principalPaid)
    interestPaid += interest
    return {
      number: index + 1,
      date: firstRepaymentDate ? getRepaymentDate(firstRepaymentDate, frequency, customIntervalDays, index) ?? undefined : undefined,
      principal: principalPaid,
      interest,
      instalment: periodPayment,
      balance,
    }
  })

  const totalInterest = schedule.reduce((total, period) => total + period.interest, 0)
  const totalRepayment = schedule.reduce((total, period) => total + period.instalment, 0)
  return {
    periods,
    periodicRate,
    totalInterest,
    instalment: schedule[0]?.instalment ?? instalment,
    totalRepayment,
    processingFee,
    additionalCharges,
    netDisbursement: Math.max(0, safePrincipal - processingFee - additionalCharges),
    schedule,
  }
}

function getRepaymentDate(firstDate: string, frequency: RepaymentFrequency, customIntervalDays: number | undefined, index: number) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(firstDate)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null

  if (frequency === 'Monthly') {
    const targetMonth = month - 1 + index
    const targetYear = year + Math.floor(targetMonth / 12)
    const normalizedMonth = targetMonth % 12
    const lastDay = new Date(targetYear, normalizedMonth + 1, 0).getDate()
    date.setFullYear(targetYear, normalizedMonth, Math.min(day, lastDay))
  } else {
    const intervalDays = frequency === 'Daily' ? 1
      : frequency === 'Weekly' ? 7
        : frequency === 'Fortnightly' ? 14
          : customIntervalDays
    if (!Number.isInteger(intervalDays) || !intervalDays || intervalDays < 1) return null
    date.setDate(date.getDate() + intervalDays * index)
  }

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
