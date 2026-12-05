import { useState } from 'react'
import { Calculator } from 'lucide-react'
import { LoanPageHeader } from '../components/LoanPageHeader'
import RepaymentScheduleTable from '../components/RepaymentScheduleTable'
import { calculateLoan, type InterestMethod, type RepaymentFrequency } from '../utils/loanCalculations'
import { formatLoanCurrency } from '../utils/loanFormatting'

export default function LoanCalculator() {
  const [principal, setPrincipal] = useState(100000)
  const [rate, setRate] = useState(18)
  const [tenure, setTenure] = useState(12)
  const [frequency, setFrequency] = useState<RepaymentFrequency>('Monthly')
  const [method, setMethod] = useState<InterestMethod>('Reducing Balance')
  const [fee, setFee] = useState(1500)
  const [charges, setCharges] = useState(500)
  const result = calculateLoan(principal, rate, tenure, frequency, method, fee, charges)

  return (
    <>
      <LoanPageHeader
        eyebrow="ESTIMATION TOOL"
        title="Loan calculator"
        description="Estimate instalments and repayment totals for personal loans."
      />
      <section className="loan-calculator">
        <article className="loan-calculator-form">
          <h2><Calculator size={18} />Loan parameters</h2>
          <div className="loan-form-grid">
            <label>Principal Amount<input type="number" min="1" value={principal} onChange={event => setPrincipal(Number(event.target.value))} /></label>
            <label>Annual Interest Rate<input type="number" min="0" value={rate} onChange={event => setRate(Number(event.target.value))} /></label>
            <label>Interest Method<select value={method} onChange={event => setMethod(event.target.value as InterestMethod)}><option>Flat</option><option>Reducing Balance</option></select></label>
            <label>Tenure (months)<input type="number" min="1" value={tenure} onChange={event => setTenure(Number(event.target.value))} /></label>
            <label>Repayment Frequency<select value={frequency} onChange={event => setFrequency(event.target.value as RepaymentFrequency)}><option>Daily</option><option>Weekly</option><option>Fortnightly</option><option>Monthly</option><option>Custom</option></select></label>
            <label>Processing Fee<input type="number" min="0" value={fee} onChange={event => setFee(Number(event.target.value))} /></label>
            <label>Additional Charges<input type="number" min="0" value={charges} onChange={event => setCharges(Number(event.target.value))} /></label>
          </div>
        </article>
        <article className="loan-calculator-result">
          <p>ESTIMATED RESULTS</p>
          <h2>{formatLoanCurrency(result.instalment)}<small> per instalment</small></h2>
          <div>
            <span>Total interest<b>{formatLoanCurrency(result.totalInterest)}</b></span>
            <span>Total repayment<b>{formatLoanCurrency(result.totalRepayment)}</b></span>
            <span>Net disbursement<b>{formatLoanCurrency(result.netDisbursement)}</b></span>
          </div>
          <small>Results are estimates for planning only.</small>
        </article>
        <article className="loan-panel loan-calculator-schedule">
          <div className="loan-panel__head"><div><p>PREVIEW</p><h2>Repayment schedule</h2></div></div>
          <RepaymentScheduleTable principal={principal} />
        </article>
      </section>
    </>
  )
}
