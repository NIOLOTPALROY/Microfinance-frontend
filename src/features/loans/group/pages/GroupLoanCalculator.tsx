import { useState } from 'react'
import { Calculator, UsersRound } from 'lucide-react'
import { LoanPageHeader } from '../../personal/components/LoanPageHeader'
import { formatLoanCurrency } from '../../personal/utils/loanFormatting'
import { calculateLoan, type InterestMethod, type RepaymentFrequency } from '../../personal/utils/loanCalculations'
import { demoLoanGroups } from '../data/demoLoanGroups'
import '../styles/group-loans.css'

export default function GroupLoanCalculator() {
  const [groupId, setGroupId] = useState(demoLoanGroups[0].id)
  const [principal, setPrincipal] = useState(250000)
  const [rate, setRate] = useState(18)
  const [tenure, setTenure] = useState(12)
  const [frequency, setFrequency] = useState<RepaymentFrequency>('Monthly')
  const [method, setMethod] = useState<InterestMethod>('Reducing Balance')
  const [fees, setFees] = useState(7500)
  const group = demoLoanGroups.find(item => item.id === groupId) ?? demoLoanGroups[0]
  const result = calculateLoan(principal, rate, tenure, frequency, method, fees)
  const share = group.members.length ? principal / group.members.length : 0
  const memberInstalment = group.members.length ? result.instalment / group.members.length : 0

  return (
    <div className="group-loan-page">
      <LoanPageHeader eyebrow="GROUP LENDING" title="Group loan calculator" description="Estimate total repayment and an indicative equal instalment share for each member." />
      <section className="group-calculator-layout">
        <article className="group-calculator-card">
          <header><span className="group-loan-wizard__icon"><Calculator size={19} /></span><div><h2>Loan assumptions</h2><p>Adjust values to update the estimate.</p></div></header>
          <div className="group-loan-fields">
            <label>Registered group<select value={groupId} onChange={event => setGroupId(event.target.value)}>{demoLoanGroups.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label>Group principal (₹)<input type="number" min="1" value={principal} onChange={event => setPrincipal(Number(event.target.value))} /></label>
            <label>Annual interest rate (%)<input type="number" min="0" step="0.1" value={rate} onChange={event => setRate(Number(event.target.value))} /></label>
            <label>Interest method<select value={method} onChange={event => setMethod(event.target.value as InterestMethod)}><option>Reducing Balance</option><option>Flat</option></select></label>
            <label>Tenure<select value={tenure} onChange={event => setTenure(Number(event.target.value))}><option value={6}>6 months</option><option value={9}>9 months</option><option value={12}>12 months</option><option value={18}>18 months</option><option value={24}>24 months</option></select></label>
            <label>Repayment frequency<select value={frequency} onChange={event => setFrequency(event.target.value as RepaymentFrequency)}><option>Weekly</option><option>Fortnightly</option><option>Monthly</option></select></label>
            <label className="group-loan-fields__wide">Total fees and charges (₹)<input type="number" min="0" value={fees} onChange={event => setFees(Number(event.target.value))} /></label>
          </div>
        </article>
        <aside className="group-calculator-results">
          <span>ESTIMATED GROUP REPAYMENT</span>
          <strong>{formatLoanCurrency(result.instalment)}<small> / {frequency.toLowerCase()} group instalment</small></strong>
          <div><span>Total interest<b>{formatLoanCurrency(result.totalInterest)}</b></span><span>Total repayment<b>{formatLoanCurrency(result.totalRepayment)}</b></span><span>Net disbursement<b>{formatLoanCurrency(result.netDisbursement)}</b></span></div>
          <section><span className="group-calculator-results__members"><UsersRound size={16} />{group.members.length} members in {group.name}</span><div><span>Indicative principal share</span><b>{formatLoanCurrency(share)} / member</b></div><div><span>Indicative instalment share</span><b>{formatLoanCurrency(memberInstalment)} / member</b></div></section>
          <small>Planning estimate only. Actual allocation may differ based on approved terms.</small>
        </aside>
        <section className="group-calculator-breakdown">
          <header><h2>Member allocation preview</h2><span>Equal-share estimate</span></header>
          <div>{group.members.map(member => <article key={member.id}><span className="member-avatar">{member.name.split(' ').map(part => part[0]).join('').slice(0, 2)}</span><span><strong>{member.name}</strong><small>{member.id}</small></span><b>{formatLoanCurrency(share)}</b></article>)}</div>
        </section>
      </section>
    </div>
  )
}
