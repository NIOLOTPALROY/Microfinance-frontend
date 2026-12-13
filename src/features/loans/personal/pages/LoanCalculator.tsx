import { useState } from 'react'
import { Calculator, CircleAlert, Coins, Percent, RotateCcw, Wallet } from 'lucide-react'
import { LoanPageHeader } from '../components/LoanPageHeader'
import RepaymentScheduleTable from '../components/RepaymentScheduleTable'
import { calculateLoan, type InterestMethod, type RepaymentFrequency } from '../utils/loanCalculations'
import { formatLoanCurrencyDetailed } from '../utils/loanFormatting'

const initialValues = {
  principal: '0',
  rate: '0',
  tenure: '0',
  frequency: 'Monthly' as RepaymentFrequency,
  method: 'Reducing Balance' as InterestMethod,
  fee: '0',
  charges: '0',
  customIntervalDays: '0',
}
const MAX_TENURE_UNITS = 600

function getDefaultFirstPaymentDate() {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function isValidDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

function getTenureUnit(frequency: RepaymentFrequency) {
  if (frequency === 'Weekly') return 'weeks'
  if (frequency === 'Fortnightly') return 'fortnights'
  if (frequency === 'Monthly') return 'months'
  return 'days'
}

function getPaymentsPerYear(frequency: RepaymentFrequency, customIntervalDays: number) {
  if (frequency === 'Custom') return 365 / customIntervalDays
  return { Daily: 365, Weekly: 52, Fortnightly: 26, Monthly: 12 }[frequency]
}

export default function LoanCalculator() {
  const [principalInput, setPrincipalInput] = useState(initialValues.principal)
  const [rateInput, setRateInput] = useState(initialValues.rate)
  const [tenureInput, setTenureInput] = useState(initialValues.tenure)
  const [frequency, setFrequency] = useState<RepaymentFrequency>(initialValues.frequency)
  const [method, setMethod] = useState<InterestMethod>(initialValues.method)
  const [feeInput, setFeeInput] = useState(initialValues.fee)
  const [chargesInput, setChargesInput] = useState(initialValues.charges)
  const [customIntervalDaysInput, setCustomIntervalDaysInput] = useState(initialValues.customIntervalDays)
  const [firstRepaymentDate, setFirstRepaymentDate] = useState(getDefaultFirstPaymentDate)

  const principal = Number(principalInput)
  const rate = Number(rateInput)
  const tenure = Number(tenureInput)
  const fee = Number(feeInput)
  const charges = Number(chargesInput)
  const customIntervalDays = Number(customIntervalDaysInput)
  const numberOfPayments = frequency === 'Custom'
    ? Math.ceil(tenure / customIntervalDays)
    : tenure
  const tenureMonths = numberOfPayments * 12 / getPaymentsPerYear(
    frequency,
    frequency === 'Custom' ? customIntervalDays : 1,
  )

  const errors = [
    !principalInput.trim() || !Number.isFinite(principal) || principal <= 0
      ? 'Enter a principal amount greater than zero.'
      : '',
    !rateInput.trim() || !Number.isFinite(rate) || rate < 0
      ? 'Enter a valid, non-negative annual interest rate.'
      : '',
    !tenureInput.trim() || !Number.isInteger(tenure) || tenure < 1 || tenure > MAX_TENURE_UNITS
      ? `Loan duration must be a whole number between 1 and ${MAX_TENURE_UNITS} ${getTenureUnit(frequency)}.`
      : '',
    !feeInput.trim() || !Number.isFinite(fee) || fee < 0
      ? 'Processing fee must be zero or a positive amount.'
      : '',
    !chargesInput.trim() || !Number.isFinite(charges) || charges < 0
      ? 'Additional charges must be zero or a positive amount.'
      : '',
    frequency === 'Custom' && (!Number.isInteger(customIntervalDays) || customIntervalDays < 1)
      ? 'Custom collection interval must be a whole number of days greater than zero.'
      : '',
    !isValidDate(firstRepaymentDate) ? 'Choose a valid first repayment date.' : '',
  ].filter(Boolean)

  const result = errors.length === 0
    ? calculateLoan(
      principal,
      rate,
      tenureMonths,
      frequency,
      method,
      fee,
      charges,
      frequency === 'Custom' ? customIntervalDays : undefined,
      firstRepaymentDate,
    )
    : null
  const totalFees = fee + charges
  const paymentFrequencyLabel = frequency === 'Custom' ? `every ${customIntervalDays} days` : frequency.toLowerCase()

  function resetCalculator() {
    setPrincipalInput(initialValues.principal)
    setRateInput(initialValues.rate)
    setTenureInput(initialValues.tenure)
    setFrequency(initialValues.frequency)
    setMethod(initialValues.method)
    setFeeInput(initialValues.fee)
    setChargesInput(initialValues.charges)
    setCustomIntervalDaysInput(initialValues.customIntervalDays)
    setFirstRepaymentDate(getDefaultFirstPaymentDate())
  }

  return (
    <>
      <LoanPageHeader
        eyebrow="REPAYMENT PLANNING"
        title="Loan calculator"
        description="Build a clear repayment estimate from your loan terms and collection schedule."
      />
      <section className="loan-calculator loan-calculator--advanced">
        <div className="loan-calculator-layout">
          <article className="loan-calculator-form loan-calculator-form--advanced">
            <header className="loan-calculator-heading">
              <span><Calculator size={19} aria-hidden="true" /></span>
              <div><h2>Loan assumptions</h2><p>Change any value to update the estimate instantly.</p></div>
              <button type="button" onClick={resetCalculator}><RotateCcw size={14} aria-hidden="true" /> Reset</button>
            </header>

            <div className="loan-calculator-fields">
              <label className="loan-calculator-field loan-calculator-field--wide">
                Principal amount (₹)
                <input type="number" min="0.01" step="0.01" inputMode="decimal" value={principalInput} onChange={event => setPrincipalInput(event.target.value)} />
              </label>
              <label className="loan-calculator-field">
                Annual interest rate (%)
                <span className="loan-calculator-input-wrap"><input type="number" min="0" step="0.01" inputMode="decimal" value={rateInput} onChange={event => setRateInput(event.target.value)} /><Percent size={15} aria-hidden="true" /></span>
              </label>
              <label className="loan-calculator-field">
                Loan duration ({getTenureUnit(frequency)})
                <input type="number" min="1" max={MAX_TENURE_UNITS} step="1" inputMode="numeric" value={tenureInput} onChange={event => setTenureInput(event.target.value)} />
                {Number.isInteger(tenure) && tenure > 0 && (frequency !== 'Custom' || Number.isInteger(customIntervalDays) && customIntervalDays > 0) && (
                  <small>{numberOfPayments} scheduled payment{numberOfPayments === 1 ? '' : 's'}</small>
                )}
              </label>
              <label className="loan-calculator-field">
                Interest method
                <select value={method} onChange={event => setMethod(event.target.value as InterestMethod)}>
                  <option>Reducing Balance</option>
                  <option>Flat</option>
                </select>
              </label>
              <label className="loan-calculator-field">
                Repayment frequency
                <select value={frequency} onChange={event => setFrequency(event.target.value as RepaymentFrequency)}>
                  <option>Daily</option><option>Weekly</option><option>Fortnightly</option><option>Monthly</option><option>Custom</option>
                </select>
              </label>
              {frequency === 'Custom' && (
                <label className="loan-calculator-field">
                  Collection interval (days)
                  <input type="number" min="1" step="1" inputMode="numeric" value={customIntervalDaysInput} onChange={event => setCustomIntervalDaysInput(event.target.value)} />
                </label>
              )}
              <label className="loan-calculator-field">
                First repayment date
                <input type="date" value={firstRepaymentDate} onChange={event => setFirstRepaymentDate(event.target.value)} />
              </label>
              <label className="loan-calculator-field">
                Processing fee (₹)
                <input type="number" min="0" step="0.01" inputMode="decimal" value={feeInput} onChange={event => setFeeInput(event.target.value)} />
              </label>
              <label className="loan-calculator-field loan-calculator-field--wide">
                Additional charges (₹)
                <input type="number" min="0" step="0.01" inputMode="decimal" value={chargesInput} onChange={event => setChargesInput(event.target.value)} />
              </label>
            </div>
            <p className="loan-calculator-form__hint"><CircleAlert size={14} aria-hidden="true" /> Duration units follow the selected frequency; Custom uses days and its collection interval. Fees affect net disbursement, not scheduled instalments.</p>
          </article>

          <aside className={`loan-calculator-result loan-calculator-result--advanced${result ? '' : ' is-invalid'}`} aria-live="polite">
            <div className="loan-calculator-result__topline">
              <span className="loan-calculator-result__icon"><Coins size={18} aria-hidden="true" /></span>
              <span>LIVE ESTIMATE</span>
              {result && <b>{result.periods} payments</b>}
            </div>
            {result ? (
              <>
                <p>Estimated instalment</p>
                <h2>{formatLoanCurrencyDetailed(result.instalment)}<small> / {paymentFrequencyLabel}</small></h2>
                <div className="loan-calculator-result__metrics">
                  <span><i>Total interest</i><b>{formatLoanCurrencyDetailed(result.totalInterest)}</b></span>
                  <span><i>Total repayment</i><b>{formatLoanCurrencyDetailed(result.totalRepayment)}</b></span>
                  <span><i>Total fees &amp; charges</i><b>{formatLoanCurrencyDetailed(totalFees)}</b></span>
                  <span><i>Net disbursement</i><b>{formatLoanCurrencyDetailed(result.netDisbursement)}</b></span>
                </div>
                <p className="loan-calculator-result__method"><Wallet size={14} aria-hidden="true" /> {method} interest · {tenure} {getTenureUnit(frequency)}</p>
              </>
            ) : (
              <div className="loan-calculator-result__errors">
                <strong>Check your loan inputs</strong>
                {errors.map(error => <span key={error}>{error}</span>)}
              </div>
            )}
            <small>Estimate only. Final repayment terms are subject to approval.</small>
          </aside>
        </div>

        <section className="loan-panel loan-calculator-schedule loan-calculator-schedule--advanced">
          <header className="loan-calculator-schedule__heading">
            <div><span>PAYMENT-BY-PAYMENT BREAKDOWN</span><h2>Repayment schedule</h2><p>{result ? `${result.periods} payments beginning ${firstRepaymentDate}` : 'A schedule will appear when all inputs are valid.'}</p></div>
            {result && <span className="loan-calculator-schedule__frequency">{paymentFrequencyLabel}</span>}
          </header>
          {result && <RepaymentScheduleTable schedule={result.schedule} />}
          {!result && <div className="loan-calculator-schedule__empty">Correct the highlighted inputs to preview each payment.</div>}
        </section>
      </section>
    </>
  )
}
