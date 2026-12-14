import { useEffect, useMemo, useState } from 'react'
import { Download, Search } from 'lucide-react'
import { LoanPageHeader } from '../components/LoanPageHeader'
import personalLoanAccountService, { type OverdueLoanAccount } from '../services/personalLoanAccountService'
import { exportLoanCsv, formatLoanCurrency } from '../utils/loanFormatting'

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

function formatAccountDate(date: string) {
  return dateFormat.format(new Date(`${date}T00:00:00`))
}

export default function OverdueLoans() {
  const [accounts, setAccounts] = useState<OverdueLoanAccount[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    personalLoanAccountService.listOverdue(controller.signal)
      .then(setAccounts)
      .catch((loadError: unknown) => {
        if (!controller.signal.aborted) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load overdue accounts.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [reloadKey])

  const filteredAccounts = useMemo(() => {
    const searchTerm = query.trim().toLowerCase()
    if (!searchTerm) return accounts
    return accounts.filter(account =>
      `${account.accountNo} ${account.customerName} ${account.memberId} ${account.branch}`
        .toLowerCase()
        .includes(searchTerm),
    )
  }, [accounts, query])

  const overdueTotal = useMemo(
    () => filteredAccounts.reduce((total, account) => total + account.overdueAmount, 0),
    [filteredAccounts],
  )

  return (
    <div className="loan-overdue-page">
      <LoanPageHeader
        title="Overdue Loans"
        description="Accounts with unpaid installments past their due date."
        action={
          <button
            className="loan-primary"
            type="button"
            disabled={!filteredAccounts.length}
            onClick={() => exportLoanCsv('overdue-personal-loans.csv', filteredAccounts.map(account => ({
              AccountNo: account.accountNo,
              MemberName: account.customerName,
              MemberId: account.memberId,
              Branch: account.branch,
              NextDueDate: account.nextDueDate,
              DaysPastDue: account.daysPastDue,
              OverdueAmount: account.overdueAmount,
              TotalOutstanding: account.due,
            })))}
          >
            <Download size={15} /> Export overdue list
          </button>
        }
      />
      {error && <div className="loan-account-load-error" role="alert">
        <span>Could not load overdue accounts: {error}</span>
        <button type="button" onClick={() => { setError(null); setLoading(true); setReloadKey(current => current + 1) }}>Retry</button>
      </div>}
      <section className="loan-account-summary" aria-label="Overdue loan summary">
        <article><span className="loan-account-summary__icon"><Search size={18} aria-hidden="true" /></span><div><span>Overdue accounts</span><strong>{loading ? '—' : filteredAccounts.length}</strong><small>Matching the current search</small></div></article>
        <article><span className="loan-account-summary__icon loan-account-summary__icon--balance"><Download size={18} aria-hidden="true" /></span><div><span>Overdue installments</span><strong>{loading ? '—' : formatLoanCurrency(overdueTotal)}</strong><small>Unpaid amounts past due date</small></div></article>
      </section>
      <section className="loan-table-panel loan-ledger-panel" aria-label="Overdue loan accounts">
        <div className="loan-ledger-toolbar">
          <label className="loan-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Search account, member or branch"
              aria-label="Search account, member or branch"
            />
          </label>
          <span>{loading ? 'Loading overdue accounts…' : `${filteredAccounts.length} overdue accounts`}</span>
        </div>
        <div className="loan-table-scroll loan-ledger-table-scroll">
          <table className="loan-table loan-ledger-table">
            <caption className="loan-ledger-sr-only">Personal loan accounts with past-due installments</caption>
            <thead>
              <tr>
                <th scope="col">Account no.</th>
                <th scope="col">Member</th>
                <th scope="col">Member ID</th>
                <th scope="col">Branch</th>
                <th scope="col">Next overdue date</th>
                <th scope="col">Days overdue</th>
                <th scope="col">Overdue amount</th>
                <th scope="col">Total outstanding</th>
              </tr>
            </thead>
            <tbody>
              {filteredAccounts.map(account => (
                <tr key={account.id}>
                  <td><b>{account.accountNo}</b></td>
                  <td className="loan-ledger-customer">{account.customerName}</td>
                  <td>{account.memberId}</td>
                  <td>{account.branch}</td>
                  <td>{formatAccountDate(account.nextDueDate)}</td>
                  <td className="loan-ledger-due">{account.daysPastDue}</td>
                  <td className="loan-ledger-due">{formatLoanCurrency(account.overdueAmount)}</td>
                  <td>{formatLoanCurrency(account.due)}</td>
                </tr>
              ))}
              {!filteredAccounts.length && !loading && !error && <tr><td colSpan={8} className="loan-ledger-empty">No overdue accounts were found.</td></tr>}
              {loading && <tr><td colSpan={8} className="loan-ledger-empty">Loading overdue accounts…</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
