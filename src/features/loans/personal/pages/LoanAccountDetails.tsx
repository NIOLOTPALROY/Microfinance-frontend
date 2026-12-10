import { useState, type FormEvent } from 'react'
import { ArrowLeft, BadgeCheck, Banknote, CalendarDays, ChevronDown, ClipboardList, Download, FileText, HandCoins, ShieldCheck, X } from 'lucide-react'
import type { PersonalLoanLedgerEntry } from '../data/demoPersonalLoanLedger'
import type { PersonalLoanApplication } from '../../applications/types'
import { exportLoanCsv, formatLoanCurrency } from '../utils/loanFormatting'
import LoanAccountDocumentPreview, { type LoanAccountDocumentType, type LoanAccountTransaction } from '../components/LoanAccountDocumentPreview'

type Props = {
  account: PersonalLoanLedgerEntry
  application?: PersonalLoanApplication
  transactions: LoanAccountTransaction[]
  onBack: () => void
  onRecordRepayment: (amount: number) => void
}

type AccountAction = 'repayment' | 'foreclosure' | null

const accountDocuments: { type: LoanAccountDocumentType; label: string; icon: typeof CalendarDays }[] = [
  { type: 'repayment-schedule', label: 'Repayment Schedule', icon: CalendarDays },
  { type: 'sanction-letter', label: 'Sanction Letter', icon: FileText },
  { type: 'standard-agreement', label: 'Loan Agreement (Standard)', icon: FileText },
  { type: 'account-summary', label: 'Account Summary', icon: ClipboardList },
]

function getAccountStatus(due: number) {
  return due > 0 ? 'Active' : 'Closed'
}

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

export default function LoanAccountDetails({ account, application, transactions, onBack, onRecordRepayment }: Props) {
  const [action, setAction] = useState<AccountAction>(null)
  const [repaymentAmount, setRepaymentAmount] = useState('')
  const [repaymentError, setRepaymentError] = useState('')
  const [foreclosureRequested, setForeclosureRequested] = useState(false)
  const [vaultMenuOpen, setVaultMenuOpen] = useState(false)
  const [documentType, setDocumentType] = useState<LoanAccountDocumentType | null>(null)
  const status = getAccountStatus(account.due)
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
        EntryType: 'Demo session repayment',
        Date: transaction.date,
        Principal: '',
        Interest: '',
        TotalRepayable: '',
        AmountPaid: transaction.amount,
        Outstanding: '',
        TransactionID: transaction.id,
        Status: 'Recorded in this session only',
      })),
    ]
    exportLoanCsv(`loan-statement-${account.accountNo}.csv`, statementRows)
  }

  function downloadPayoffEstimate() {
    exportLoanCsv(`foreclosure-estimate-${account.accountNo}.csv`, [{
      LoanAccountNo: account.accountNo,
      MemberName: account.customerName,
      OutstandingBalance: account.due,
      AdditionalFees: 'Not available in demo data',
      EstimateNote: 'Estimate only; confirm final settlement with the branch.',
    }])
  }

  function submitRepayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amount = Number(repaymentAmount)
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setRepaymentError('Enter a whole-rupee repayment amount greater than zero.')
      return
    }
    if (amount > account.due) {
      setRepaymentError(`The amount cannot exceed the outstanding balance of ${formatLoanCurrency(account.due)}.`)
      return
    }
    onRecordRepayment(amount)
    setRepaymentAmount('')
    setRepaymentError('')
    setAction(null)
  }

  function closeAction() {
    setAction(null)
    setRepaymentError('')
    setForeclosureRequested(false)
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
          <button type="button" className="loan-account-action-foreclose" disabled={account.due <= 0} onClick={() => setAction('foreclosure')}><ShieldCheck size={15} /> Foreclose</button>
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
            <div><span>No guarantor information is available for this demo account.</span></div>
          </section>
        </aside>
      </div>

      <section className="loan-account-detail-panel loan-account-transactions">
        <header><div><span>ACCOUNT ACTIVITY</span><h2>Transaction history</h2></div><small>{transactions.length} session {transactions.length === 1 ? 'entry' : 'entries'}</small></header>
        {transactions.length ? (
          <div className="loan-table-scroll">
            <table className="loan-table loan-account-transaction-table">
              <thead><tr><th scope="col">SL No.</th><th scope="col">Date</th><th scope="col">Transaction ID</th><th scope="col">Amount</th><th scope="col">Type</th><th scope="col">Status</th></tr></thead>
              <tbody>
                {transactions.map((transaction, index) => (
                  <tr key={transaction.id}>
                    <td>{index + 1}</td>
                    <td>{formatAccountDate(transaction.date)}</td>
                    <td><strong>{transaction.id}</strong></td>
                    <td>{formatLoanCurrency(transaction.amount)}</td>
                    <td>Repayment</td>
                    <td><span className="loan-account-local-status">Session only</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="loan-account-transaction-empty">
            <FileText size={21} aria-hidden="true" />
            <strong>No transaction history recorded</strong>
            <span>Repayment transactions will appear here after they are entered in this demo session.</span>
          </div>
        )}
      </section>

      <p className="loan-account-demo-note">Demo account view. Repayment entries are held in this page session only and are not sent to a backend.</p>

      {action === 'repayment' && (
        <div className="loan-account-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) closeAction() }}>
          <section className="loan-account-modal" role="dialog" aria-modal="true" aria-labelledby="loan-account-repayment-title">
            <header><div><span>DEMO SESSION ONLY</span><h2 id="loan-account-repayment-title">Record repayment</h2></div><button type="button" onClick={closeAction} aria-label="Close repayment dialog"><X size={18} /></button></header>
            <p>Enter a payment for loan account <strong>{account.accountNo}</strong>. This updates the account in this page session only.</p>
            <div className="loan-account-modal-balance"><span>Outstanding balance</span><strong>{formatLoanCurrency(account.due)}</strong></div>
            <form onSubmit={submitRepayment}>
              <label>Repayment amount<input type="number" min="1" max={account.due} step="1" value={repaymentAmount} onChange={event => setRepaymentAmount(event.target.value)} autoFocus required /></label>
              {repaymentError && <p className="loan-account-modal-error" role="alert">{repaymentError}</p>}
              <footer><button type="button" className="loan-account-modal-secondary" onClick={closeAction}>Cancel</button><button type="submit" className="loan-account-modal-submit">Record repayment</button></footer>
            </form>
          </section>
        </div>
      )}

      {action === 'foreclosure' && (
        <div className="loan-account-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) closeAction() }}>
          <section className="loan-account-modal" role="dialog" aria-modal="true" aria-labelledby="loan-account-foreclosure-title">
            <header><div><span>SETTLEMENT REVIEW</span><h2 id="loan-account-foreclosure-title">Foreclosure estimate</h2></div><button type="button" onClick={closeAction} aria-label="Close foreclosure dialog"><X size={18} /></button></header>
            <p>Review the current balance before contacting the branch. Any applicable fees are not available in this demo.</p>
            <div className="loan-account-modal-balance"><span>Estimated outstanding</span><strong>{formatLoanCurrency(account.due)}</strong></div>
            {foreclosureRequested ? (
              <div className="loan-account-foreclosure-success" role="status"><BadgeCheck size={18} /> Request noted in this session. No payment or backend action was performed.</div>
            ) : (
              <footer>
                <button type="button" className="loan-account-modal-secondary" onClick={downloadPayoffEstimate}>Download estimate</button>
                <button type="button" className="loan-account-modal-submit" onClick={() => setForeclosureRequested(true)}>Request foreclosure</button>
              </footer>
            )}
          </section>
        </div>
      )}

      {documentType && (
        <LoanAccountDocumentPreview
          account={account}
          application={application}
          transactions={transactions}
          documentType={documentType}
          onClose={() => setDocumentType(null)}
        />
      )}
    </div>
  )
}
