import { useState, type FormEvent } from 'react'
import { ArrowLeft, BadgeCheck, Banknote, CalendarDays, ChevronDown, ClipboardList, Download, FileText, HandCoins, X } from 'lucide-react'
import { exportLoanCsv, formatLoanCurrency } from '../utils/loanFormatting'
import LoanAccountDocumentPreview, { type LoanAccountDocumentType } from '../components/LoanAccountDocumentPreview'
import type { LoanAccount, RepaymentInput } from '../services/personalLoanAccountService'

type Props = {
  account: LoanAccount
  onBack: () => void
  onRecordRepayment: (input: RepaymentInput) => Promise<void>
}

type AccountAction = 'repayment' | 'settlement' | null

const accountDocuments: { type: LoanAccountDocumentType; label: string; icon: typeof CalendarDays }[] = [
  { type: 'repayment-schedule', label: 'Repayment Schedule', icon: CalendarDays },
  { type: 'sanction-letter', label: 'Sanction Letter', icon: FileText },
  { type: 'standard-agreement', label: 'Loan Agreement (Standard)', icon: FileText },
  { type: 'account-summary', label: 'Account Summary', icon: ClipboardList },
]

function getInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
}

function formatAccountDate(date: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${date}T00:00:00`))
}

export default function LoanAccountDetails({ account, onBack, onRecordRepayment }: Props) {
  const [action, setAction] = useState<AccountAction>(null)
  const [repaymentAmount, setRepaymentAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<RepaymentInput['paymentMethod']>('Cash')
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [repaymentError, setRepaymentError] = useState('')
  const [repaymentPending, setRepaymentPending] = useState(false)
  const [vaultMenuOpen, setVaultMenuOpen] = useState(false)
  const [documentType, setDocumentType] = useState<LoanAccountDocumentType | null>(null)
  const transactions = account.transactions
  const status = account.status
  const paidPercent = account.payable ? Math.min(100, Math.round((account.payment / account.payable) * 100)) : 0

  function downloadStatement() {
    const statementRows = [
      {
        LoanAccountNo: account.accountNo,
        MemberName: account.customerName,
        EntryType: 'Account summary',
        Date: account.loanDate,
        Principal: account.amount,
        Interest: account.interest,
        TotalRepayable: account.payable,
        AmountPaid: account.payment,
        Outstanding: account.due,
        TransactionID: '',
        Status: status,
      },
      ...transactions.map(transaction => ({
        LoanAccountNo: account.accountNo,
        MemberName: account.customerName,
        EntryType: 'Repayment',
        Date: transaction.date,
        Principal: '',
        Interest: '',
        TotalRepayable: '',
        AmountPaid: transaction.amount,
        Outstanding: '',
        TransactionID: transaction.id,
        PaymentMethod: transaction.paymentMethod,
        Reference: transaction.reference ?? '',
        ReceivedBy: transaction.receivedBy,
      })),
    ]
    exportLoanCsv(`loan-statement-${account.accountNo}.csv`, statementRows)
  }

  function downloadPayoffEstimate() {
    exportLoanCsv(`settlement-estimate-${account.accountNo}.csv`, [{
      LoanAccountNo: account.accountNo,
      MemberName: account.customerName,
      OutstandingBalance: account.due,
      AdditionalFees: 'Confirm against the approved loan terms',
      EstimateNote: 'Estimate only; confirm the final settlement amount with the branch.',
    }])
  }

  async function submitRepayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amount = Number(repaymentAmount)
    if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(Math.round(amount * 100))) {
      setRepaymentError('Enter a valid repayment amount greater than zero.')
      return
    }
    if (amount > account.due) {
      setRepaymentError(`The amount cannot exceed the outstanding balance of ${formatLoanCurrency(account.due)}.`)
      return
    }
    setRepaymentPending(true)
    setRepaymentError('')
    try {
      await onRecordRepayment({
        amount,
        paymentMethod,
        reference: reference.trim() || undefined,
        notes: notes.trim() || undefined,
      })
      setRepaymentAmount('')
      setReference('')
      setNotes('')
      setAction(null)
    } catch (error) {
      setRepaymentError(error instanceof Error ? error.message : 'Could not record this repayment.')
    } finally {
      setRepaymentPending(false)
    }
  }

  function closeAction() {
    if (repaymentPending) return
    setAction(null)
    setRepaymentError('')
  }

  return (
    <div className="loan-account-detail">
      <header className="loan-account-detail-topbar">
        <div className="loan-account-detail-title">
          <button type="button" className="loan-account-back" onClick={onBack}><ArrowLeft size={17} /> Back</button>
          <div>
            <span>LOAN ACCOUNT</span>
            <h1>{account.accountNo}</h1>
          </div>
        </div>
        <div className="loan-account-detail-actions" aria-label="Account actions">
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
              <div className="loan-account-vault-menu" role="menu" aria-label="Account documents">
                {accountDocuments.map(({ type, label, icon: Icon }) => (
                  <button
                    type="button"
                    role="menuitem"
                    key={type}
                    onClick={() => {
                      setDocumentType(type)
                      setVaultMenuOpen(false)
                    }}
                  >
                    <Icon size={16} aria-hidden="true" /> <span>{label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button type="button" className="loan-account-action-primary" disabled={account.due <= 0} onClick={() => setAction('repayment')}><Banknote size={15} /> Repayment</button>
          <button type="button" onClick={downloadStatement}><FileText size={15} /> Statement</button>
          <button type="button" className="loan-account-action-foreclose" disabled={account.due <= 0} onClick={() => { setRepaymentAmount(account.due.toFixed(2)); setAction('settlement') }}><BadgeCheck size={15} /> Settle account</button>
        </div>
      </header>

      <div className="loan-account-detail-grid">
        <aside className="loan-account-profile-card">
          <span className="loan-account-profile-avatar">{getInitials(account.customerName)}</span>
          <h2>{account.customerName}</h2>
          <span className={`loan-status loan-status--${status.toLowerCase()}`}>{status}</span>
          <div className="loan-account-profile-separator" />
          <div className="loan-account-profile-line"><span>Loan account</span><strong>{account.accountNo}</strong></div>
          <div className="loan-account-profile-line"><span>Disbursed on</span><strong>{formatAccountDate(account.loanDate)}</strong></div>
          <div className="loan-account-profile-metrics">
            <article><span>Principal</span><strong>{formatLoanCurrency(account.amount)}</strong></article>
            <article><span>Paid so far</span><strong>{formatLoanCurrency(account.payment)}</strong></article>
          </div>
        </aside>

        <section className="loan-account-intelligence">
          <div className="loan-account-detail-kpis">
            <article><span className="loan-account-detail-kpi-icon"><HandCoins size={17} /></span><div><small>Loan amount</small><strong>{formatLoanCurrency(account.amount)}</strong></div></article>
            <article><span className="loan-account-detail-kpi-icon loan-account-detail-kpi-icon--balance"><Banknote size={17} /></span><div><small>Outstanding balance</small><strong>{formatLoanCurrency(account.due)}</strong></div></article>
            <article><span className="loan-account-detail-kpi-icon loan-account-detail-kpi-icon--paid"><BadgeCheck size={17} /></span><div><small>Repayment progress</small><strong>{paidPercent}%</strong></div></article>
          </div>

          <section className="loan-account-detail-panel">
            <header><div><span>ACCOUNT OVERVIEW</span><h2>Account intelligence</h2></div><CalendarDays size={18} aria-hidden="true" /></header>
            <div className="loan-account-intelligence-grid">
              <article><span>Disbursement date</span><strong>{formatAccountDate(account.loanDate)}</strong></article>
              <article><span>Principal amount</span><strong>{formatLoanCurrency(account.amount)}</strong></article>
              <article><span>Total interest</span><strong>{formatLoanCurrency(account.interest)}</strong></article>
              <article><span>Total payable</span><strong>{formatLoanCurrency(account.payable)}</strong></article>
              <article><span>Total paid</span><strong>{formatLoanCurrency(account.payment)}</strong></article>
              <article><span>Current balance</span><strong>{formatLoanCurrency(account.due)}</strong></article>
            </div>
            <div className="loan-account-progress">
              <div><span>Repayment completion</span><strong>{paidPercent}%</strong></div>
              <span role="progressbar" aria-label={`${paidPercent}% repaid`} aria-valuenow={paidPercent} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${paidPercent}%` }} /></span>
              <small>{formatLoanCurrency(account.payment)} paid of {formatLoanCurrency(account.payable)}</small>
            </div>
          </section>
        </section>

        <aside className="loan-account-detail-side">
          <section className="loan-account-detail-panel loan-account-payment-panel">
            <header><div><span>ACCOUNT SUMMARY</span><h2>Payment breakdown</h2></div></header>
            <div className="loan-account-breakdown">
              <div><span>Loan principal</span><strong>{formatLoanCurrency(account.amount)}</strong></div>
              <div><span>Interest</span><strong>{formatLoanCurrency(account.interest)}</strong></div>
              <div className="loan-account-breakdown-total"><span>Total payable</span><strong>{formatLoanCurrency(account.payable)}</strong></div>
              <div><span>Paid to date</span><strong>{formatLoanCurrency(account.payment)}</strong></div>
              <div className="loan-account-breakdown-outstanding"><span>Outstanding</span><strong>{formatLoanCurrency(account.due)}</strong></div>
            </div>
          </section>
          <section className="loan-account-detail-panel loan-account-guarantor">
            <header><div><span>SUPPORTING DETAILS</span><h2>Guarantor</h2></div></header>
            <div className="loan-account-breakdown">
              <div><span>Name</span><strong>{account.guarantor.name || 'Not recorded'}</strong></div>
              <div><span>Relationship</span><strong>{account.guarantor.relationship || '—'}</strong></div>
              <div><span>Mobile</span><strong>{account.guarantor.mobileNumber || '—'}</strong></div>
              <div><span>Identity verification</span><strong>{account.guarantor.identityVerificationStatus || '—'}</strong></div>
            </div>
          </section>
        </aside>
      </div>

      <section className="loan-account-detail-panel loan-account-transactions">
        <header><div><span>APPROVED TERMS</span><h2>Repayment schedule</h2></div><small>{account.schedule.length} instalments</small></header>
        {account.schedule.length ? (
          <div className="loan-table-scroll">
            <table className="loan-table loan-account-transaction-table">
              <thead><tr><th scope="col">No.</th><th scope="col">Due date</th><th scope="col">Installment</th><th scope="col">Paid</th><th scope="col">Status</th></tr></thead>
              <tbody>
                {account.schedule.map(installment => (
                  <tr key={installment.installmentNumber}>
                    <td>{installment.installmentNumber}</td>
                    <td>{formatAccountDate(installment.dueDate)}</td>
                    <td>{formatLoanCurrency(installment.amount)}</td>
                    <td>{formatLoanCurrency(installment.paidAmount)}</td>
                    <td><span className={`loan-status loan-status--${installment.status.toLowerCase()}`}>{installment.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="loan-account-transaction-empty"><strong>No installment schedule was returned for this account.</strong></div>}
      </section>

      <section className="loan-account-detail-panel loan-account-transactions">
        <header><div><span>ACCOUNT ACTIVITY</span><h2>Transaction history</h2></div><small>{transactions.length} {transactions.length === 1 ? 'entry' : 'entries'}</small></header>
        {transactions.length ? (
          <div className="loan-table-scroll">
            <table className="loan-table loan-account-transaction-table">
              <thead><tr><th scope="col">SL No.</th><th scope="col">Date</th><th scope="col">Transaction ID</th><th scope="col">Amount</th><th scope="col">Method</th><th scope="col">Reference</th><th scope="col">Received by</th></tr></thead>
              <tbody>
                {transactions.map((transaction, index) => (
                  <tr key={transaction.id}>
                    <td>{index + 1}</td>
                    <td>{formatAccountDate(transaction.date)}</td>
                    <td><strong>{transaction.id}</strong></td>
                    <td>{formatLoanCurrency(transaction.amount)}</td>
                    <td>{transaction.paymentMethod}</td>
                    <td>{transaction.reference || '—'}</td>
                    <td>{transaction.receivedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="loan-account-transaction-empty">
            <FileText size={21} aria-hidden="true" />
            <strong>No transaction history recorded</strong>
            <span>Persisted repayment transactions will appear here when recorded.</span>
          </div>
        )}
      </section>

      {action === 'repayment' && (
        <div className="loan-account-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) closeAction() }}>
          <section className="loan-account-modal" role="dialog" aria-modal="true" aria-labelledby="loan-account-repayment-title">
            <header><div><span>ACCOUNT PAYMENT</span><h2 id="loan-account-repayment-title">Record repayment</h2></div><button type="button" onClick={closeAction} aria-label="Close repayment dialog"><X size={18} /></button></header>
            <p>Record a received payment for loan account <strong>{account.accountNo}</strong>.</p>
            <div className="loan-account-modal-balance"><span>Outstanding balance</span><strong>{formatLoanCurrency(account.due)}</strong></div>
            <form onSubmit={submitRepayment}>
              <label>Repayment amount<input type="number" min="0.01" max={account.due} step="0.01" value={repaymentAmount} onChange={event => setRepaymentAmount(event.target.value)} autoFocus required /></label>
              <label>Payment method<select value={paymentMethod} onChange={event => setPaymentMethod(event.target.value as RepaymentInput['paymentMethod'])}><option>Cash</option><option>Bank transfer</option><option>UPI</option><option>Cheque</option></select></label>
              <label>Reference (optional)<input type="text" maxLength={100} value={reference} onChange={event => setReference(event.target.value)} /></label>
              <label>Notes (optional)<input type="text" maxLength={500} value={notes} onChange={event => setNotes(event.target.value)} /></label>
              {repaymentError && <p className="loan-account-modal-error" role="alert">{repaymentError}</p>}
              <footer><button type="button" className="loan-account-modal-secondary" onClick={closeAction} disabled={repaymentPending}>Cancel</button><button type="submit" className="loan-account-modal-submit" disabled={repaymentPending}>{repaymentPending ? 'Saving…' : 'Record repayment'}</button></footer>
            </form>
          </section>
        </div>
      )}

      {action === 'settlement' && (
        <div className="loan-account-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) closeAction() }}>
          <section className="loan-account-modal" role="dialog" aria-modal="true" aria-labelledby="loan-account-foreclosure-title">
            <header><div><span>ACCOUNT SETTLEMENT</span><h2 id="loan-account-foreclosure-title">Settle account</h2></div><button type="button" onClick={closeAction} aria-label="Close settlement dialog"><X size={18} /></button></header>
            <p>Record the confirmed full outstanding amount to close this account. Confirm any applicable settlement terms with the branch before accepting payment.</p>
            <div className="loan-account-modal-balance"><span>Estimated outstanding</span><strong>{formatLoanCurrency(account.due)}</strong></div>
            <button type="button" className="loan-account-modal-secondary" onClick={downloadPayoffEstimate}>Download estimate</button>
            <button type="button" className="loan-account-modal-submit" onClick={() => { setRepaymentAmount(account.due.toFixed(2)); setAction('repayment') }}>Record settlement payment</button>
          </section>
        </div>
      )}

      {documentType && (
        <LoanAccountDocumentPreview
          account={account}
          transactions={transactions}
          documentType={documentType}
          onClose={() => setDocumentType(null)}
        />
      )}
    </div>
  )
}
