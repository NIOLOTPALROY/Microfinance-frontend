import { useMemo, useState } from 'react'
import { BadgeCheck, Download, HandCoins, Search, Users } from 'lucide-react'
import { LoanPageHeader } from '../components/LoanPageHeader'
import type { LoanAccountTransaction } from '../components/LoanAccountDocumentPreview'
import type { LoanApplication, PersonalLoanApplication } from '../../applications/types'
import { demoPersonalLoanLedger } from '../data/demoPersonalLoanLedger'
import { exportLoanCsv, formatLoanCurrency } from '../utils/loanFormatting'
import LoanAccountDetails from './LoanAccountDetails'

type AccountStatus = 'Active' | 'Closed'
type StatusFilter = 'All accounts' | AccountStatus

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

function getAccountStatus(due: number): AccountStatus {
  return due > 0 ? 'Active' : 'Closed'
}

function formatAccountDate(date: string) {
  return dateFormat.format(new Date(`${date}T00:00:00`))
}

function getInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
}

function findLatestMemberApplication(applications: LoanApplication[], customerName: string) {
  const normalizedName = customerName.trim().toLocaleLowerCase()
  let latestApplication: PersonalLoanApplication | undefined

  for (const application of applications) {
    if (application.loanType !== 'Personal' || application.applicantName.trim().toLocaleLowerCase() !== normalizedName) continue
    if (!latestApplication || application.submittedAt > latestApplication.submittedAt) latestApplication = application
  }

  return latestApplication
}

export default function AllLoanAccounts({ applications }: { applications: LoanApplication[] }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('All accounts')
  const [accountRows, setAccountRows] = useState(demoPersonalLoanLedger)
  const [selectedAccountNo, setSelectedAccountNo] = useState<string | null>(null)
  const [transactionsByAccount, setTransactionsByAccount] = useState<Record<string, LoanAccountTransaction[]>>({})

  const accounts = useMemo(() => accountRows.filter(account => {
    const matchesSearch = `${account.accountNo} ${account.customerName}`.toLowerCase().includes(query.trim().toLowerCase())
    const matchesStatus = status === 'All accounts' || getAccountStatus(account.due) === status
    return matchesSearch && matchesStatus
  }), [accountRows, query, status])

  const totals = useMemo(() => accountRows.reduce((result, account) => ({
    principal: result.principal + account.amount,
    outstanding: result.outstanding + account.due,
    active: result.active + Number(account.due > 0),
    closed: result.closed + Number(account.due === 0),
  }), { principal: 0, outstanding: 0, active: 0, closed: 0 }), [accountRows])

  const selectedAccount = accountRows.find(account => account.accountNo === selectedAccountNo)
  const selectedApplication = selectedAccount
    ? findLatestMemberApplication(applications, selectedAccount.customerName)
    : undefined

  function recordRepayment(accountNo: string, amount: number) {
    setAccountRows(current => current.map(account => account.accountNo === accountNo
      ? { ...account, payment: account.payment + amount, due: Math.max(0, account.due - amount) }
      : account))
    const now = new Date()
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    setTransactionsByAccount(current => ({
      ...current,
      [accountNo]: [
        { id: `DEMO-${now.getTime()}`, date, amount },
        ...(current[accountNo] ?? []),
      ],
    }))
  }

  if (selectedAccount) {
    return (
      <LoanAccountDetails
        account={selectedAccount}
        application={selectedApplication}
        transactions={transactionsByAccount[selectedAccount.accountNo] ?? []}
        onBack={() => setSelectedAccountNo(null)}
        onRecordRepayment={amount => recordRepayment(selectedAccount.accountNo, amount)}
      />
    )
  }

  return (
    <div className="loan-accounts-page">
      <LoanPageHeader
        eyebrow="ACCOUNT PORTFOLIO"
        title="All Loan Accounts"
        description="A clear view of member accounts, disbursements, repayments and outstanding balances."
        action={
          <button
            className="loan-primary"
            type="button"
            disabled={!accounts.length}
            onClick={() => exportLoanCsv('loan-account-inventory.csv', accounts.map((account, index) => ({
              SerialNumber: index + 1,
              LoanAccountNo: account.accountNo,
              MemberName: account.customerName,
              DisbursementDate: account.loanDate,
              Principal: account.amount,
              TotalRepayable: account.payable,
              Repaid: account.payment,
              Outstanding: account.due,
              Status: getAccountStatus(account.due),
            })))}
          >
            <Download size={15} /> Export accounts
          </button>
        }
      />

      <section className="loan-account-summary" aria-label="Loan account portfolio summary">
        <article>
          <span className="loan-account-summary__icon"><Users size={18} aria-hidden="true" /></span>
          <div><span>Total accounts</span><strong>{accountRows.length}</strong><small>Across the portfolio</small></div>
        </article>
        <article>
          <span className="loan-account-summary__icon loan-account-summary__icon--active"><BadgeCheck size={18} aria-hidden="true" /></span>
          <div><span>Active accounts</span><strong>{totals.active}</strong><small>With balance outstanding</small></div>
        </article>
        <article>
          <span className="loan-account-summary__icon loan-account-summary__icon--closed"><BadgeCheck size={18} aria-hidden="true" /></span>
          <div><span>Closed accounts</span><strong>{totals.closed}</strong><small>Fully repaid</small></div>
        </article>
        <article>
          <span className="loan-account-summary__icon loan-account-summary__icon--balance"><HandCoins size={18} aria-hidden="true" /></span>
          <div><span>Outstanding balance</span><strong>{formatLoanCurrency(totals.outstanding)}</strong><small>Principal disbursed: {formatLoanCurrency(totals.principal)}</small></div>
        </article>
      </section>

      <section className="loan-table-panel loan-account-panel" aria-label="Loan account inventory">
        <div className="loan-account-toolbar">
          <label className="loan-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Search account number or member"
              aria-label="Search account number or member"
            />
          </label>
          <label className="loan-account-status-filter">
            <span>Account status</span>
            <select
              value={status}
              onChange={event => {
                const value = event.target.value
                if (value === 'All accounts' || value === 'Active' || value === 'Closed') setStatus(value)
              }}
            >
              <option>All accounts</option>
              <option>Active</option>
              <option>Closed</option>
            </select>
          </label>
          <span className="loan-account-result-count">{accounts.length} of {accountRows.length} accounts</span>
        </div>

        <div className="loan-table-scroll loan-account-table-scroll">
          <table className="loan-table loan-account-table">
            <caption className="loan-ledger-sr-only">Loan account inventory showing member, disbursement, repayment, outstanding balance and status</caption>
            <thead>
              <tr>
                <th scope="col">SL No.</th>
                <th scope="col">Loan account no.</th>
                <th scope="col">Member name</th>
                <th scope="col">Disbursed on</th>
                <th scope="col">Loan amount</th>
                <th scope="col">Total repayable</th>
                <th scope="col">Repaid</th>
                <th scope="col">Outstanding</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((account, index) => {
                const paidPercent = account.payable ? Math.min(100, Math.round((account.payment / account.payable) * 100)) : 0
                const accountStatus = getAccountStatus(account.due)
                return (
                  <tr key={account.accountNo}>
                    <td>{index + 1}</td>
                    <td><button type="button" className="loan-account-number" onClick={() => setSelectedAccountNo(account.accountNo)} aria-label={`View account ${account.accountNo}`}>{account.accountNo}</button></td>
                    <td>
                      <div className="loan-account-member">
                        <span className="loan-account-avatar" aria-hidden="true">{getInitials(account.customerName)}</span>
                        <strong>{account.customerName}</strong>
                      </div>
                    </td>
                    <td>{formatAccountDate(account.loanDate)}</td>
                    <td>{formatLoanCurrency(account.amount)}</td>
                    <td>{formatLoanCurrency(account.payable)}</td>
                    <td>
                      <div className="loan-account-repaid">
                        <strong>{formatLoanCurrency(account.payment)}</strong>
                        <span role="progressbar" aria-label={`${paidPercent}% repaid`} aria-valuenow={paidPercent} aria-valuemin={0} aria-valuemax={100}>
                          <i style={{ width: `${paidPercent}%` }} />
                        </span>
                        <small>{paidPercent}% repaid</small>
                      </div>
                    </td>
                    <td className={account.due > 0 ? 'loan-account-outstanding' : 'loan-positive'}>{formatLoanCurrency(account.due)}</td>
                    <td><span className={`loan-status loan-status--${accountStatus.toLowerCase()}`}>{accountStatus}</span></td>
                  </tr>
                )
              })}
              {!accounts.length && <tr><td colSpan={9} className="loan-account-empty">No loan accounts match your search and filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
