import { useState, type FormEvent } from 'react'
import { ArrowLeft, BadgeCheck, Banknote, CalendarDays, ChevronDown, Download, FileText, HandCoins, MapPin, UsersRound, X } from 'lucide-react'
import { exportLoanCsv, formatLoanCurrency } from '../../personal/utils/loanFormatting'
import type { LoanGroup, GroupLoanRecord } from '../data/groupLoanTypes'
import GroupLoanDocumentPreview, { type GroupLoanDocumentType } from './GroupLoanDocumentPreview'
import { notifyError, notifySuccess } from '../../../../services/notifications'

export type GroupLoanPayment = {
  id: string
  date: string
  amount: number
  paymentMethod: 'Cash' | 'Bank transfer' | 'UPI' | 'Cheque'
  reference?: string
  principalAllocated?: number | null
  interestAllocated?: number | null
}

export type GroupLoanRepaymentSubmission = {
  amount: number
  paymentMethod: PaymentMethod
  reference?: string
  idempotencyKey: string
}

type Props = {
  loan: GroupLoanRecord
  group?: LoanGroup
  payments: GroupLoanPayment[]
  onBack: () => void
  onRecordRepayment: (payment: GroupLoanRepaymentSubmission) => Promise<void>
}

type PaymentMethod = GroupLoanPayment['paymentMethod']

function formatAccountDate(value: string) {
  if (value === '—') return value
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${value}T00:00:00`))
}

export default function GroupLoanAccountDetails({
  loan,
  group,
  payments,
  onBack,
  onRecordRepayment,
}: Props) {
  const [vaultMenuOpen, setVaultMenuOpen] = useState(false)
  const [repaymentOpen, setRepaymentOpen] = useState(false)
  const [repaymentAmount, setRepaymentAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash')
  const [paymentReference, setPaymentReference] = useState('')
  const [repaymentError, setRepaymentError] = useState('')
  const [pendingRepayment, setPendingRepayment] = useState<GroupLoanRepaymentSubmission | null>(null)
  const [savingRepayment, setSavingRepayment] = useState(false)
  const [documentType, setDocumentType] = useState<GroupLoanDocumentType | null>(null)
  const principalRepaid = Math.max(0, loan.principal - loan.outstanding)
  const repaymentProgress = loan.principal > 0
    ? Math.min(100, Math.round((principalRepaid / loan.principal) * 100))
    : 0

  function downloadStatement() {
    exportLoanCsv(`group-loan-statement-${loan.id}.csv`, [
      {
        GroupLoanAccount: loan.id,
        Group: loan.groupName,
        EntryType: 'Account summary',
        Date: '',
        Amount: loan.principal,
        Outstanding: loan.outstanding,
        Status: loan.status,
      },
      ...payments.map(payment => ({
        GroupLoanAccount: loan.id,
        Group: loan.groupName,
        EntryType: 'Repayment',
        Date: payment.date,
        Amount: payment.amount,
        PrincipalAllocated: payment.principalAllocated ?? 'Not itemized',
        InterestAllocated: payment.interestAllocated ?? 'Not itemized',
        PaymentMethod: payment.paymentMethod,
        Reference: payment.reference ?? '',
        Outstanding: '',
        Status: loan.status,
      })),
    ])
  }

  async function submitRepayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amount = Number(repaymentAmount)
    if (!Number.isFinite(amount) || amount <= 0) {
      setRepaymentError('Enter a repayment amount greater than zero.')
      return
    }
    if (amount > loan.outstanding) {
      setRepaymentError(`The amount cannot exceed the outstanding balance of ${formatLoanCurrency(loan.outstanding)}.`)
      return
    }
    const submission = pendingRepayment ?? {
      amount,
      paymentMethod,
      reference: paymentReference.trim() || undefined,
      idempotencyKey: crypto.randomUUID(),
    }
    setSavingRepayment(true)
    setRepaymentError('')
    try {
      await onRecordRepayment(submission)
    } catch (error) {
      setPendingRepayment(submission)
      const message = error instanceof Error ? error.message : 'The repayment could not be recorded.'
      setRepaymentError(message)
      notifyError(message)
      setSavingRepayment(false)
      return
    }
    notifySuccess('Group loan repayment recorded successfully.')
    setSavingRepayment(false)
    setPendingRepayment(null)
    setRepaymentOpen(false)
    setRepaymentError('')
    setRepaymentAmount('')
    setPaymentReference('')
  }

  return (
    <div className="loan-account-detail group-loan-account-detail">
      <header className="loan-account-detail-topbar">
        <div className="loan-account-detail-title">
          <button type="button" className="loan-account-back" onClick={onBack}><ArrowLeft size={17} /> Back to group loans</button>
          <div>
            <span>GROUP LOAN ACCOUNT</span>
            <h1>{loan.id}</h1>
          </div>
        </div>
        <div className="loan-account-detail-actions" aria-label="Group account actions">
          <div
            className="loan-account-vault-control"
            onMouseEnter={() => setVaultMenuOpen(true)}
            onMouseLeave={() => setVaultMenuOpen(false)}
            onKeyDown={event => {
              if (event.key === 'Escape') setVaultMenuOpen(false)
            }}
            onBlur={event => {
              const nextTarget = event.relatedTarget
              if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) setVaultMenuOpen(false)
            }}
          >
            <button type="button" className="loan-account-action-primary" aria-expanded={vaultMenuOpen} aria-haspopup="menu" onClick={() => setVaultMenuOpen(true)} onFocus={() => setVaultMenuOpen(true)}>
              <Download size={15} /> Download Vault <ChevronDown size={14} />
            </button>
            {vaultMenuOpen && (
              <div className="loan-account-vault-menu" role="menu" aria-label="Group account documents">
                <button type="button" role="menuitem" onClick={() => { setDocumentType('consolidated-schedule'); setVaultMenuOpen(false) }}><CalendarDays size={16} aria-hidden="true" /><span>Consolidated Schedule</span></button>
                <button type="button" role="menuitem" onClick={() => { setDocumentType('separate-schedule'); setVaultMenuOpen(false) }}><UsersRound size={16} aria-hidden="true" /><span>Separate Schedule</span></button>
                <button type="button" role="menuitem" onClick={() => { setDocumentType('sanction-letter'); setVaultMenuOpen(false) }}><FileText size={16} aria-hidden="true" /><span>Group Sanction Letter</span></button>
              </div>
            )}
          </div>
          <button type="button" className="loan-account-action-primary" disabled={loan.outstanding <= 0} onClick={() => { setRepaymentOpen(true); setRepaymentError('') }}><Banknote size={15} /> Repayment</button>
          <button type="button" onClick={downloadStatement}><FileText size={15} /> Statement</button>
        </div>
      </header>

      <div className="loan-account-detail-grid">
        <aside className="loan-account-profile-card">
          <span className="loan-account-profile-avatar"><UsersRound size={23} /></span>
          <h2>{loan.groupName}</h2>
          <span className={`group-loan-status group-loan-status--${loan.status.toLowerCase()}`}>{loan.status}</span>
          <div className="loan-account-profile-separator" />
          <div className="loan-account-profile-line"><span>Group loan account</span><strong>{loan.id}</strong></div>
          <div className="loan-account-profile-line"><span>Group ID</span><strong>{loan.groupId}</strong></div>
          <div className="loan-account-profile-line"><span>Branch</span><strong>{loan.branch}</strong></div>
          <div className="loan-account-profile-metrics">
            <article><span>Principal</span><strong>{formatLoanCurrency(loan.principal)}</strong></article>
            <article><span>Members</span><strong>{group?.members.length ?? '—'}</strong></article>
          </div>
        </aside>

        <section className="loan-account-intelligence">
          <div className="loan-account-detail-kpis">
            <article><span className="loan-account-detail-kpi-icon"><HandCoins size={17} /></span><div><small>Loan principal</small><strong>{formatLoanCurrency(loan.principal)}</strong></div></article>
            <article><span className="loan-account-detail-kpi-icon loan-account-detail-kpi-icon--balance"><Banknote size={17} /></span><div><small>Outstanding balance</small><strong>{formatLoanCurrency(loan.outstanding)}</strong></div></article>
            <article><span className="loan-account-detail-kpi-icon loan-account-detail-kpi-icon--paid"><BadgeCheck size={17} /></span><div><small>Principal repaid estimate</small><strong>{repaymentProgress}%</strong></div></article>
          </div>

          <section className="loan-account-detail-panel">
            <header><div><span>ACCOUNT OVERVIEW</span><h2>Group account details</h2></div><CalendarDays size={18} aria-hidden="true" /></header>
            <div className="loan-account-intelligence-grid">
              <article><span>Group name</span><strong>{loan.groupName}</strong></article>
              <article><span>Group ID</span><strong>{loan.groupId}</strong></article>
              <article><span>Branch</span><strong>{loan.branch}</strong></article>
              <article><span>Instalment frequency</span><strong>{loan.frequency}</strong></article>
              <article><span>Instalment amount</span><strong>{formatLoanCurrency(loan.instalment)}</strong></article>
              <article><span>Next due date</span><strong>{formatAccountDate(loan.nextDue)}</strong></article>
            </div>
            <div className="loan-account-progress">
              <div><span>Principal repayment progress (estimate)</span><strong>{repaymentProgress}%</strong></div>
              <span role="progressbar" aria-label={`${repaymentProgress}% of principal repaid (estimate)`} aria-valuenow={repaymentProgress} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${repaymentProgress}%` }} /></span>
              <small>Estimated principal repaid: {formatLoanCurrency(principalRepaid)}</small>
            </div>
          </section>
        </section>

        <aside className="loan-account-detail-side">
          <section className="loan-account-detail-panel loan-account-payment-panel">
            <header><div><span>ACCOUNT SUMMARY</span><h2>Payment breakdown</h2></div></header>
            <div className="loan-account-breakdown">
              <div><span>Loan principal</span><strong>{formatLoanCurrency(loan.principal)}</strong></div>
              <div><span>Principal repaid (estimate)</span><strong>{formatLoanCurrency(principalRepaid)}</strong></div>
              <div className="loan-account-breakdown-outstanding"><span>Outstanding balance</span><strong>{formatLoanCurrency(loan.outstanding)}</strong></div>
              <div><span>Instalment amount</span><strong>{formatLoanCurrency(loan.instalment)}</strong></div>
              <div><span>Days overdue</span><strong>{loan.daysOverdue}</strong></div>
            </div>
          </section>
          <section className="loan-account-detail-panel loan-account-guarantor">
            <header><div><span>GROUP DETAILS</span><h2>Location and membership</h2></div><MapPin size={18} aria-hidden="true" /></header>
            <div className="loan-account-breakdown">
              <div><span>Branch</span><strong>{loan.branch}</strong></div>
              <div><span>Members in group</span><strong>{group?.members.length ?? 'Not available'}</strong></div>
              <div><span>Group leader</span><strong>{group?.members.find(member => member.id === group.leaderId)?.name ?? 'Not recorded'}</strong></div>
              <div><span>Group eligibility</span><strong>{group?.status ?? 'Not available'}</strong></div>
            </div>
          </section>
        </aside>
      </div>

      <section className="loan-account-detail-panel loan-account-transactions">
        <header><div><span>UPCOMING PAYMENT</span><h2>Next repayment</h2></div><small>{loan.nextDue === '—' ? 'No upcoming instalment' : loan.frequency}</small></header>
        {loan.nextDue !== '—' ? (
          <div className="loan-table-scroll">
            <table className="loan-table loan-account-transaction-table">
              <thead><tr><th scope="col">Due date</th><th scope="col">Instalment</th><th scope="col">Status</th></tr></thead>
              <tbody><tr>
                <td>{formatAccountDate(loan.nextDue)}</td>
                <td>{formatLoanCurrency(loan.instalment)}</td>
                <td><span className={`group-loan-status group-loan-status--${loan.status.toLowerCase()}`}>{loan.status === 'Overdue' ? 'Overdue' : 'Upcoming'}</span></td>
              </tr></tbody>
            </table>
          </div>
        ) : <div className="loan-account-transaction-empty"><strong>No future instalments are recorded for this account.</strong></div>}
        <p className="group-loan-account-note">Repayment dates and balances are calculated from the saved group loan account schedule.</p>
      </section>

      <section className="loan-account-detail-panel loan-account-transactions">
        <header><div><span>ACCOUNT ACTIVITY</span><h2>Repayment history</h2></div><small>{payments.length} {payments.length === 1 ? 'entry' : 'entries'}</small></header>
        {payments.length ? (
          <div className="loan-table-scroll">
            <table className="loan-table loan-account-transaction-table">
              <thead><tr><th scope="col">Date</th><th scope="col">Transaction ID</th><th scope="col">Amount</th><th scope="col">Principal</th><th scope="col">Interest</th><th scope="col">Method</th><th scope="col">Reference</th></tr></thead>
              <tbody>{payments.map(payment => (
                <tr key={payment.id}>
                  <td>{formatAccountDate(payment.date)}</td>
                  <td><strong>{payment.id}</strong></td>
                  <td>{formatLoanCurrency(payment.amount)}</td>
                  <td>{payment.principalAllocated === null || payment.principalAllocated === undefined ? 'Not itemized' : formatLoanCurrency(payment.principalAllocated)}</td>
                  <td>{payment.interestAllocated === null || payment.interestAllocated === undefined ? 'Not itemized' : formatLoanCurrency(payment.interestAllocated)}</td>
                  <td>{payment.paymentMethod}</td>
                  <td>{payment.reference || '—'}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <div className="loan-account-transaction-empty"><strong>No repayments have been recorded for this account.</strong></div>}
      </section>

      <section className="loan-account-detail-panel loan-account-transactions">
        <header><div><span>GROUP MEMBERS</span><h2>Member roster</h2></div><small>{group?.members.length ?? 0} members</small></header>
        {group?.members.length ? (
          <div className="loan-table-scroll">
            <table className="loan-table loan-account-transaction-table">
              <thead><tr><th scope="col">No.</th><th scope="col">Member name</th><th scope="col">Member ID</th><th scope="col">KYC status</th><th scope="col">Principal allocation</th><th scope="col">Net disbursement</th></tr></thead>
              <tbody>{group.members.map((member, index) => {
                const allocation = loan.memberAllocations?.find(item => item.memberId === member.id)
                return (
                  <tr key={member.id}>
                    <td>{index + 1}</td>
                    <td><strong>{member.name}</strong></td>
                    <td>{member.id}</td>
                    <td>{member.kycStatus}</td>
                    <td>{allocation ? formatLoanCurrency(allocation.principal) : 'Not recorded'}</td>
                    <td>{allocation ? formatLoanCurrency(allocation.netDisbursement) : 'Not recorded'}</td>
                  </tr>
                )
              })}</tbody>
            </table>
          </div>
        ) : <div className="loan-account-transaction-empty"><strong>Group member details are not available.</strong></div>}
      </section>

      {repaymentOpen && (
        <div className="loan-account-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setRepaymentOpen(false) }}>
          <section className="loan-account-modal" role="dialog" aria-modal="true" aria-labelledby="group-loan-repayment-title">
            <header><div><span>GROUP ACCOUNT PAYMENT</span><h2 id="group-loan-repayment-title">Record repayment</h2></div><button type="button" onClick={() => setRepaymentOpen(false)} aria-label="Close repayment dialog"><X size={18} /></button></header>
            <p>Record a received payment for group loan account <strong>{loan.id}</strong>.</p>
            <form onSubmit={submitRepayment}>
              <label>Repayment amount<input type="number" min="0.01" max={loan.outstanding} step="0.01" value={repaymentAmount} onChange={event => setRepaymentAmount(event.target.value)} autoFocus required disabled={savingRepayment || pendingRepayment !== null} /></label>
              <label>Payment method<select value={paymentMethod} onChange={event => setPaymentMethod(event.target.value as PaymentMethod)} disabled={savingRepayment || pendingRepayment !== null}><option>Cash</option><option>Bank transfer</option><option>UPI</option><option>Cheque</option></select></label>
              <label>Reference (optional)<input value={paymentReference} onChange={event => setPaymentReference(event.target.value)} placeholder="Receipt or transaction reference" disabled={savingRepayment || pendingRepayment !== null} /></label>
              {repaymentError && <p className="loan-account-modal-error" role="alert">{repaymentError}</p>}
              <footer><button type="button" className="loan-account-modal-secondary" onClick={() => setRepaymentOpen(false)} disabled={savingRepayment}>Cancel</button><button type="submit" className="loan-account-modal-submit" disabled={savingRepayment}>{savingRepayment ? 'Saving…' : pendingRepayment ? 'Retry repayment' : 'Record repayment'}</button></footer>
            </form>
          </section>
        </div>
      )}
      {documentType && (
        <GroupLoanDocumentPreview
          loan={loan}
          group={group}
          documentType={documentType}
          onClose={() => setDocumentType(null)}
        />
      )}
    </div>
  )
}
