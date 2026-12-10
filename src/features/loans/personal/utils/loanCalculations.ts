export type InterestMethod = 'Flat' | 'Reducing Balance'
export type RepaymentFrequency = 'Daily' | 'Weekly' | 'Fortnightly' | 'Monthly' | 'Custom'

export function calculateLoan(
  principal: number,
  annualRate: number,
  tenure: number,
  frequency: RepaymentFrequency,
  method: InterestMethod,
  processingFee = 0,
  additionalCharges = 0,
  customIntervalDays?: number,
) {
  const safePrincipal = Math.max(0, principal)
  const paymentsPerYear: Record<RepaymentFrequency, number> = {
    Daily: 365,
    Weekly: 52,
    Fortnightly: 26,
    Monthly: 12,
    Custom: Number.isInteger(customIntervalDays) && customIntervalDays! > 0 ? 365 / customIntervalDays! : 12,
  }
  const periods = Math.max(1, Math.round(tenure * (paymentsPerYear[frequency] / 12)))
  const periodicRate = annualRate / 100 / paymentsPerYear[frequency]

  let totalInterest: number
  let instalment: number
  if (method === 'Flat') {
    totalInterest = safePrincipal * (annualRate / 100) * (tenure / 12)
    instalment = (safePrincipal + totalInterest) / periods
  } else {
    instalment = periodicRate === 0
      ? safePrincipal / periods
      : safePrincipal * periodicRate * Math.pow(1 + periodicRate, periods) / (Math.pow(1 + periodicRate, periods) - 1)
    totalInterest = (instalment * periods) - safePrincipal
  }

  const totalRepayment = safePrincipal + totalInterest
  return {
    periods,
    periodicRate,
    totalInterest,
    instalment,
    totalRepayment,
    processingFee,
    additionalCharges,
    netDisbursement: Math.max(1, safePrincipal - processingFee - additionalCharges),
  }
}
