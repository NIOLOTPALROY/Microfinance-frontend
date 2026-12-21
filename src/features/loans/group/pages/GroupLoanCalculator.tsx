import { useEffect, useMemo, useState } from 'react'
import { Calculator, UsersRound } from 'lucide-react'
import { LoanPageHeader } from '../../personal/components/LoanPageHeader'
import { formatLoanCurrency } from '../../personal/utils/loanFormatting'
import { calculateLoan, type InterestMethod, type RepaymentFrequency } from '../../personal/utils/loanCalculations'
import type { LoanGroup } from '../data/groupLoanTypes'
import groupLoanService from '../services/groupLoanService'
import '../styles/group-loans.css'

export default function GroupLoanCalculator() {
  const [groups, setGroups] = useState<LoanGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [groupId, setGroupId] = useState('')
  const [principal, setPrincipal] = useState(250000)
  const [rate, setRate] = useState(18)
  const [tenure, setTenure] = useState(12)
  const [frequency, setFrequency] = useState<RepaymentFrequency>('Monthly')
  const [method, setMethod] = useState<InterestMethod>('Reducing Balance')
  const [fees, setFees] = useState(7500)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError(null)
    groupLoanService.listGroups(controller.signal)
      .then(loaded => {
        if (controller.signal.aborted) return
        setGroups(loaded)
        setGroupId(current => loaded.find(group => group.id === current)?.id ?? loaded[0]?.id ?? '')
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setLoadError(error instanceof Error ? error.message : 'Could not load registered groups.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  const group = groups.find(item => item.id === groupId) ?? null
  const safePrincipal = Math.max(0, Number.isFinite(principal) ? principal : 0)
  const safeRate = Math.min(36, Math.max(0, Number.isFinite(rate) ? rate : 0))
  const safeFees = Math.max(0, Number.isFinite(fees) ? fees : 0)
  const result = useMemo(
    () => calculateLoan(safePrincipal, safeRate, tenure, frequency, method, safeFees),
    [frequency, method, safeFees, safePrincipal, safeRate, tenure],
  )
  const memberCount = group?.members.length ?? 0
  const share = memberCount ? safePrincipal / memberCount : 0
  const memberInstalment = memberCount ? result.instalment / memberCount : 0

  if (loading) {
    return (
      <div className="group-loan-page">
        <LoanPageHeader eyebrow="GROUP LENDING" title="Group loan calculator" description="Loading registered groups…" />
        <div className="loan-empty"><strong>Loading calculator data…</strong></div>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="group-loan-page">
        <LoanPageHeader eyebrow="GROUP LENDING" title="Group loan calculator" description="Calculator unavailable" />
        <div className="loan-empty" role="alert"><strong>{loadError}</strong></div>
      </div>
    )
  }

  if (!group) {
    return (
      <div className="group-loan-page">
        <LoanPageHeader eyebrow="GROUP LENDING" title="Group loan calculator" description="Create a registered group before running a calculator estimate." />
        <div className="loan-empty"><strong>No registered groups found</strong><span>Create a group from Group Creation first.</span></div>
      </div>
    )
  }

  return (
    <div className="group-loan-page">
      <LoanPageHeader eyebrow="GROUP LENDING" title="Group loan calculator" description="Estimate the group repayment and an equal member-share preview using real registered groups." />
      <section className="group-calculator-layout">
        <article className="group-calculator-card">
          <header><span className="group-loan-wizard__icon"><Calculator size={19} /></span><div><h2>Loan assumptions</h2><p>Adjust values to update the estimate.</p></div></header>
          <div className="group-loan-fields">
            <label>
              Registered group
              <select value={groupId} onChange={event => setGroupId(event.target.value)}>
                {groups.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label>Group principal (₹)<input type="number" min="1" value={principal} onChange={event => setPrincipal(Number(event.target.value))} /></label>
            <label>Annual interest rate (%)<input type="number" min="0" max="36" step="0.1" value={rate} onChange={event => setRate(Number(event.target.value))} /></label>
            <label>Interest method<select value={method} onChange={event => setMethod(event.target.value as InterestMethod)}><option>Reducing Balance</option><option>Flat</option></select></label>
            <label>Tenure (months)<select value={tenure} onChange={event => setTenure(Number(event.target.value))}><option value={6}>6 months</option><option value={9}>9 months</option><option value={12}>12 months</option><option value={18}>18 months</option><option value={24}>24 months</option></select></label>
            <label>Repayment frequency<select value={frequency} onChange={event => setFrequency(event.target.value as RepaymentFrequency)}><option>Weekly</option><option>Fortnightly</option><option>Monthly</option></select></label>
            <label className="group-loan-fields__wide">Total fees and charges (₹)<input type="number" min="0" value={fees} onChange={event => setFees(Number(event.target.value))} /></label>
          </div>
        </article>
        <aside className="group-calculator-results">
          <span>ESTIMATED GROUP REPAYMENT</span>
          <strong>{formatLoanCurrency(result.instalment)}<small> / {frequency.toLowerCase()} group instalment</small></strong>
          <div>
            <span>Total interest<b>{formatLoanCurrency(result.totalInterest)}</b></span>
            <span>Total repayment<b>{formatLoanCurrency(result.totalRepayment)}</b></span>
            <span>Net disbursement<b>{formatLoanCurrency(result.netDisbursement)}</b></span>
          </div>
          <section>
            <span className="group-calculator-results__members"><UsersRound size={16} />{memberCount} members in {group.name}</span>
            <div><span>Indicative principal share</span><b>{formatLoanCurrency(share)} / member</b></div>
            <div><span>Indicative instalment share</span><b>{formatLoanCurrency(memberInstalment)} / member</b></div>
          </section>
          <small>Planning estimate only. Actual allocation may differ based on approved terms.</small>
        </aside>
        <section className="group-calculator-breakdown">
          <header><h2>Member allocation preview</h2><span>Equal-share estimate</span></header>
          <div>
            {group.members.map(member => (
              <article key={member.id}>
                <span className="member-avatar">{member.name.split(' ').map(part => part[0]).join('').slice(0, 2)}</span>
                <span><strong>{member.name}</strong><small>{member.id}</small></span>
                <b>{formatLoanCurrency(share)}</b>
              </article>
            ))}
          </div>
        </section>
      </section>
    </div>
  )
}
