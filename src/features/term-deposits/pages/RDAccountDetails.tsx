import { useState, type FormEvent } from 'react'
import { ArrowLeft, BadgeCheck, Banknote, CalendarDays, ChevronDown, Download, FileText, HandCoins, PiggyBank, UsersRound, X } from 'lucide-react'
import { exportLoanCsv, formatLoanCurrency } from '../../loans/personal/utils/loanFormatting'
import type { RDAccount, RDAccountPayment, RDStatus } from '../types'
import { formatRDDate, getLocalDateInputValue, getRDInstallmentSchedule } from '../utils/rdCalculations'
import RDAccountDocumentPreview, { type RDAccountDocumentType } from './RDAccountDocumentPreview'
import '../../loans/personal/styles/personal-loans.css'
import '../styles/term-deposits.css'

type Props = {
  account: RDAccount
  payments: RDAccountPayment[]
  onBack: () => void
  onRecordRepayment: (payment: RDAccountPayment) => void
}

type PaymentMethod = RDAccountPayment['paymentMethod']

function getStatusClass(status: RDStatus) {
  return `rd-status rd-status--${status.toLowerCase()}`
}

export default function RDAccountDetails({ account, payments, onBack, onRecordRepayment }: Props) {
  const [vaultMenuOpen, setVaultMenuOpen] = useState(false)
  const [repaymentOpen, setRepaymentOpen] = useState(false)
  const [repaymentAmount, setRepaymentAmount] = useState(String(account.installmentAmount))
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash')
  const [paymentReference, setPaymentReference] = useState('')
  const [repaymentError, setRepaymentError] = useState('')
  const [documentType, setDocumentType] = useState<RDAccountDocumentType | null>(null)
  const schedule = getRDInstallmentSchedule(
    account.startDate,
    account.tenurePeriods,
    account.installmentAmount,
    account.frequency,
    account.paidInstallments,
    getLocalDateInputValue(),
    account.gracePeriodDays,
  )
  const nextInstallment = schedule.find(installment => installment.status === 'Due' || installment.status === 'Overdue')
  const accountStatus = account.status === 'Active' && schedule.some(installment => installment.status === 'Overdue')
    ? 'Overdue'
    : account.status
  const paidAmount = account.installmentAmount * account.paidInstallments
  const totalDeposits = account.installmentAmount * account.tenurePeriods
  const progress = account.tenurePeriods
    ? Math.min(100, Math.round((account.paidInstallments / account.tenurePeriods) * 100))
    : 0

  function downloadStatement() {
    exportLoanCsv(`rd-statement-${account.id}.csv`, [
      {
        RDAccount: account.id,
        Product: account.productName,
        Member: account.member.name,
        EntryType: 'Account summary',
        Date: account.startDate,
        Frequency: account.frequency,
        InstalmentAmount: account.installmentAmount,
        TenurePeriods: account.tenurePeriods,
        TotalDeposits: totalDeposits,
        DepositsCollected: paidAmount,
        MaturityValue: account.maturityAmount,
        Status: accountStatus,
      },
      ...payments.map(payment => ({
        RDAccount: account.id,
        Product: account.productName,
        Member: account.member.name,
        EntryType: 'Instalment collection',
        Date: payment.date,
        Amount: payment.amount,
        PaymentMethod: payment.paymentMethod,
        Reference: payment.reference ?? '',
        Status: accountStatus,
      })),
    ])
  }

  function submitRepayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amount = Number(repaymentAmount)
    if (!Number.isFinite(amount) || amount <= 0) {
      setRepaymentError('Enter an instalment amount greater than zero.')
      return
    }
    if (Math.abs(amount - account.installmentAmount) > 0.001) {
      setRepaymentError(`The scheduled instalment is ${formatLoanCurrency(account.installmentAmount)}.`)
      return
    }
    if (account.paidInstallments >= account.tenurePeriods) {
      setRepaymentError('All scheduled instalments have already been collected.')
      return
    }
    onRecordRepayment({
      id: `${account.id}-PAY-${Date.now()}`,
      date: getLocalDateInputValue(),
      amount,
      paymentMethod,
      reference: paymentReference.trim() || undefined,
    })
    setRepaymentOpen(false)
    setRepaymentError('')
    setPaymentReference('')
  }

  return (
    <div className="loan-account-detail rd-account-detail">
      <header className="loan-account-detail-topbar">
        <div className="loan-account-detail-title">
          <button type="button" className="loan-account-back" onClick={onBack}><ArrowLeft size={17} /> Back to RD accounts</button>
          <div><span>RECURRING DEPOSIT ACCOUNT</span><h1>{account.id}</h1></div>
        </div>
        <div className="loan-account-detail-actions" aria-label="RD account actions">
          <div
            className="loan-account-vault-control"
            onMouseEnter={() => setVaultMenuOpen(true)}
            onMouseLeave={() => setVaultMenuOpen(false)}
            onKeyDown={event => { if (event.key === 'Escape') setVaultMenuOpen(false) }}
            onBlur={event => {
              const nextTarget = event.relatedTarget
              if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) setVaultMenuOpen(false)
            }}
          >
            <button type="button" className="loan-account-action-primary" aria-expanded={vaultMenuOpen} aria-haspopup="menu" onClick={() => setVaultMenuOpen(true)} onFocus={() => setVaultMenuOpen(true)}>
              <Download size={15} /> Download Vault <ChevronDown size={14} />
            </button>
            {vaultMenuOpen && (
              <div className="loan-account-vault-menu" role="menu" aria-label="RD account documents">
                <button type="button" role="menuitem" onClick={() => { setDocumentType('consolidated-schedule'); setVaultMenuOpen(false) }}><CalendarDays size={16} aria-hidden="true" /><span>Consolidated Schedule</span></button>
                <button type="button" role="menuitem" onClick={() => { setDocumentType('separate-schedule'); setVaultMenuOpen(false) }}><UsersRound size={16} aria-hidden="true" /><span>Separate Schedule</span></button>
                <button type="button" role="menuitem" onClick={() => { setDocumentType('account-certificate'); setVaultMenuOpen(false) }}><FileText size={16} aria-hidden="true" /><span>RD Account Certificate</span></button>
              </div>
            )}
          </div>
          <button type="button" className="loan-account-action-primary" disabled={accountStatus !== 'Active' && accountStatus !== 'Overdue'} onClick={() => { setRepaymentOpen(true); setRepaymentError('') }}><Banknote size={15} /> Repayment</button>
          <button type="button" onClick={downloadStatement}><FileText size={15} /> Statement</button>
        </div>
      </header>

      <div className="loan-account-detail-grid">
        <aside className="loan-account-profile-card">
          <span className="loan-account-profile-avatar"><PiggyBank size={24} /></span>
          <h2>{account.member.name}</h2>
          <span className={getStatusClass(accountStatus)}>{accountStatus}</span>
          <div className="loan-account-profile-separator" />
          <div className="loan-account-profile-line"><span>RD account</span><strong>{account.id}</strong></div>
          <div className="loan-account-profile-line"><span>Member ID</span><strong>{account.member.id}</strong></div>
          <div className="loan-account-profile-line"><span>Product</span><strong>{account.productName}</strong></div>
          <div className="loan-account-profile-metrics">
            <article><span>Instalment</span><strong>{formatLoanCurrency(account.installmentAmount)}</strong></article>
            <article><span>Collected</span><strong>{account.paidInstallments}/{account.tenurePeriods}</strong></article>
          </div>
        </aside>

        <section className="loan-account-intelligence">
          <div className="loan-account-detail-kpis">
            <article><span className="loan-account-detail-kpi-icon"><HandCoins size={17} /></span><div><small>Total deposits</small><strong>{formatLoanCurrency(totalDeposits)}</strong></div></article>
            <article><span className="loan-account-detail-kpi-icon loan-account-detail-kpi-icon--balance"><Banknote size={17} /></span><div><small>Collected so far</small><strong>{formatLoanCurrency(paidAmount)}</strong></div></article>
            <article><span className="loan-account-detail-kpi-icon loan-account-detail-kpi-icon--paid"><BadgeCheck size={17} /></span><div><small>Collection progress</small><strong>{progress}%</strong></div></article>
          </div>
          <section className="loan-account-detail-panel">
            <header><div><span>ACCOUNT OVERVIEW</span><h2>RD account details</h2></div><CalendarDays size={18} aria-hidden="true" /></header>
            <div className="loan-account-intelligence-grid">
              <article><span>Member name</span><strong>{account.member.name}</strong></article>
              <article><span>Branch</span><strong>{account.member.branch}</strong></article>
              <article><span>Frequency</span><strong>{account.frequency}</strong></article>
              <article><span>Tenure</span><strong>{account.tenurePeriods} {account.frequency.toLowerCase()} deposits</strong></article>
              <article><span>Annual interest rate</span><strong>{account.annualRate}% p.a.</strong></article>
              <article><span>Next due date</span><strong>{nextInstallment ? formatRDDate(nextInstallment.dueDate) : '—'}</strong></article>
              <article><span>Lock period</span><strong>{account.lockPeriod === 0 ? 'No lock' : `${account.lockPeriod} ${account.lockPeriodFrequency.toLowerCase()}`}</strong></article>
              <article><span>Grace period</span><strong>{account.gracePeriodDays} days</strong></article>
              <article><span>Maturity date</span><strong>{formatRDDate(account.maturityDate)}</strong></article>
            </div>
            <div className="loan-account-progress">
              <div><span>Instalments collected</span><strong>{progress}%</strong></div>
              <span role="progressbar" aria-label={`${progress}% of instalments collected`} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${progress}%` }} /></span>
              <small>{account.paidInstallments} of {account.tenurePeriods} instalments collected</small>
            </div>
          </section>
        </section>

        <aside className="loan-account-detail-side">
          <section className="loan-account-detail-panel loan-account-payment-panel">
            <header><div><span>ACCOUNT SUMMARY</span><h2>Deposit breakdown</h2></div></header>
            <div className="loan-account-breakdown">
              <div><span>Scheduled deposits</span><strong>{formatLoanCurrency(totalDeposits)}</strong></div>
              <div><span>Deposited to date</span><strong>{formatLoanCurrency(paidAmount)}</strong></div>
              <div className="loan-account-breakdown-total"><span>Estimated interest</span><strong>{formatLoanCurrency(account.interestEarned)}</strong></div>
              <div><span>Annual rate</span><strong>{account.annualRate}% p.a.</strong></div>
              <div className="loan-account-breakdown-outstanding"><span>Estimated maturity value</span><strong>{formatLoanCurrency(account.maturityAmount)}</strong></div>
            </div>
          </section>
          <section className="loan-account-detail-panel loan-account-guarantor">
            <header><div><span>NOMINEE DETAILS</span><h2>Nominee</h2></div></header>
            <div className="loan-account-breakdown">
              <div><span>Name</span><strong>{account.nomineeName || 'Not recorded'}</strong></div>
              <div><span>Relationship</span><strong>{account.nomineeRelationship || '—'}</strong></div>
              <div><span>Date of birth</span><strong>{account.nomineeDateOfBirth ? formatRDDate(account.nomineeDateOfBirth) : '—'}</strong></div>
              <div><span>ID proof</span><strong>{account.nomineeProof || '—'}</strong></div>
            </div>
          </section>
        </aside>
      </div>

      <section className="loan-account-detail-panel loan-account-transactions">
        <header><div><span>APPROVED TERMS</span><h2>Instalment schedule</h2></div><small>{schedule.length} instalments · {account.frequency}</small></header>
        {schedule.length ? (
          <div className="loan-table-scroll">
            <table className="loan-table loan-account-transaction-table">
              <thead><tr><th scope="col">No.</th><th scope="col">Due date</th><th scope="col">Instalment</th><th scope="col">Status</th></tr></thead>
              <tbody>{schedule.map(installment => (
                <tr key={installment.number}>
                  <td>{installment.number}</td>
                  <td>{formatRDDate(installment.dueDate)}</td>
                  <td>{formatLoanCurrency(installment.amount)}</td>
                  <td>{installment.status}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <div className="loan-account-transaction-empty"><strong>No instalment schedule is available.</strong></div>}
      </section>

      <section className="loan-account-detail-panel loan-account-transactions">
        <header><div><span>ACCOUNT ACTIVITY</span><h2>Collection history</h2></div><small>{payments.length} {payments.length === 1 ? 'entry' : 'entries'}</small></header>
        {payments.length ? (
          <div className="loan-table-scroll">
            <table className="loan-table loan-account-transaction-table">
              <thead><tr><th scope="col">Date</th><th scope="col">Transaction ID</th><th scope="col">Amount</th><th scope="col">Method</th><th scope="col">Reference</th></tr></thead>
              <tbody>{payments.map(payment => (
                <tr key={payment.id}><td>{formatRDDate(payment.date)}</td><td><strong>{payment.id}</strong></td><td>{formatLoanCurrency(payment.amount)}</td><td>{payment.paymentMethod}</td><td>{payment.reference || '—'}</td></tr>
              ))}</tbody>
            </table>
          </div>
        ) : <div className="loan-account-transaction-empty"><strong>No instalment collections recorded in this demo session.</strong></div>}
      </section>

      {repaymentOpen && (
        <div className="loan-account-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setRepaymentOpen(false) }}>
          <section className="loan-account-modal" role="dialog" aria-modal="true" aria-labelledby="rd-account-repayment-title">
            <header><div><span>RD INSTALMENT COLLECTION</span><h2 id="rd-account-repayment-title">Record repayment</h2></div><button type="button" onClick={() => setRepaymentOpen(false)} aria-label="Close repayment dialog"><X size={18} /></button></header>
            <p>Record the scheduled instalment for RD account <strong>{account.id}</strong>.</p>
            <div className="loan-account-modal-balance"><span>Scheduled instalment</span><strong>{formatLoanCurrency(account.installmentAmount)}</strong></div>
            <form onSubmit={submitRepayment}>
              <label>Instalment amount<input type="number" min={account.installmentAmount} max={account.installmentAmount} step="0.01" value={repaymentAmount} onChange={event => setRepaymentAmount(event.target.value)} autoFocus required /></label>
              <label>Payment method<select value={paymentMethod} onChange={event => setPaymentMethod(event.target.value as PaymentMethod)}><option>Cash</option><option>Bank transfer</option><option>UPI</option><option>Cheque</option></select></label>
              <label>Reference (optional)<input maxLength={100} value={paymentReference} onChange={event => setPaymentReference(event.target.value)} placeholder="Receipt or transaction reference" /></label>
              {repaymentError && <p className="loan-account-modal-error" role="alert">{repaymentError}</p>}
              <footer><button type="button" className="loan-account-modal-secondary" onClick={() => setRepaymentOpen(false)}>Cancel</button><button type="submit" className="loan-account-modal-submit">Record instalment</button></footer>
            </form>
          </section>
        </div>
      )}
      {documentType && <RDAccountDocumentPreview account={{ ...account, status: accountStatus }} documentType={documentType} onClose={() => setDocumentType(null)} />}
    </div>
  )
}
