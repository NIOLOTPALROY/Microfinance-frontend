import { useState } from 'react'
import type { LoanRepaymentPeriod } from '../utils/loanCalculations'
import { formatLoanCurrencyDetailed } from '../utils/loanFormatting'

const INITIAL_VISIBLE_PERIODS = 12

function formatRepaymentDate(value?: string) {
  if (!value) return '—'
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default function RepaymentScheduleTable({ schedule }: { schedule: LoanRepaymentPeriod[] }) {
  const [showAllPeriods, setShowAllPeriods] = useState(false)
  const visibleSchedule = showAllPeriods ? schedule : schedule.slice(0, INITIAL_VISIBLE_PERIODS)
  const totalPrincipal = schedule.reduce((total, period) => total + period.principal, 0)
  const totalInterest = schedule.reduce((total, period) => total + period.interest, 0)
  const totalRepayment = schedule.reduce((total, period) => total + period.instalment, 0)

  return (
    <div className="loan-calculator-schedule__content">
      <div className="loan-calculator-schedule__table-wrap">
        <table className="loan-schedule loan-schedule--calculator">
          <thead>
            <tr><th>#</th><th>Due date</th><th>Principal</th><th>Interest</th><th>Payment</th><th>Balance</th></tr>
          </thead>
          <tbody>
            {visibleSchedule.map(period => (
              <tr key={period.number}>
                <td>{period.number}</td>
                <td>{formatRepaymentDate(period.date)}</td>
                <td>{formatLoanCurrencyDetailed(period.principal)}</td>
                <td>{formatLoanCurrencyDetailed(period.interest)}</td>
                <td>{formatLoanCurrencyDetailed(period.instalment)}</td>
                <td>{formatLoanCurrencyDetailed(period.balance)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={2}>Total ({schedule.length} payments)</th>
              <td>{formatLoanCurrencyDetailed(totalPrincipal)}</td>
              <td>{formatLoanCurrencyDetailed(totalInterest)}</td>
              <td>{formatLoanCurrencyDetailed(totalRepayment)}</td>
              <td>—</td>
            </tr>
          </tfoot>
        </table>
      </div>
      {schedule.length > INITIAL_VISIBLE_PERIODS && (
        <button className="loan-calculator-schedule__toggle" type="button" onClick={() => setShowAllPeriods(value => !value)}>
          {showAllPeriods ? 'Show first 12 payments' : `Show all ${schedule.length} payments`}
        </button>
      )}
      <p className="loan-calculator-schedule__note">The final payment is adjusted to clear the remaining balance. Fees and charges are excluded from repayments and deducted from the net disbursement.</p>
    </div>
  )
}
