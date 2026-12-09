import { calculateLoan } from '../utils/loanCalculations'
import { formatLoanCurrency } from '../utils/loanFormatting'

export default function RepaymentScheduleTable({ principal }: { principal: number }) {
  const result = calculateLoan(principal, 18, 12, 'Monthly', 'Reducing Balance')

  return (
    <table className="loan-schedule">
      <thead>
        <tr><th>#</th><th>Due Date</th><th>Principal</th><th>Interest</th><th>Instalment</th></tr>
      </thead>
      <tbody>
        {Array.from({ length: 6 }, (_, index) => (
          <tr key={index}>
            <td>{index + 1}</td>
            <td>{`${String(index + 8).padStart(2, '0')} Dec 2026`}</td>
            <td>{formatLoanCurrency(principal / 12)}</td>
            <td>{formatLoanCurrency(result.totalInterest / 12)}</td>
            <td>{formatLoanCurrency(result.instalment)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
