import { useEffect, useMemo, useRef, useState } from 'react'
import { BadgeCheck, Download, HandCoins, Search, Users } from 'lucide-react'
import { LoanPageHeader } from '../components/LoanPageHeader'
import personalLoanAccountService, {
  type LoanAccount,
  type LoanAccountStatus,
  type LoanAccountSummary,
} from '../services/personalLoanAccountService'
import { exportLoanCsv, formatLoanCurrency } from '../utils/loanFormatting'
import LoanAccountDetails from './LoanAccountDetails'

type StatusFilter = 'All accounts' | LoanAccountStatus

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

function formatAccountDate(date: string) {
  return dateFormat.format(new Date(`${date}T00:00:00`))
}

function getInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
}

export default function AllLoanAccounts() {
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('All accounts')
  const [accountRows, setAccountRows] = useState<LoanAccountSummary[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const pageSize = 25
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedAccountNo, setSelectedAccountNo] = useState<string | null>(null)
  const [selectedAccount, setSelectedAccount] = useState<LoanAccount | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const latestDebouncedQuery = useRef(debouncedQuery)

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const nextQuery = query.trim()
      if (nextQuery === latestDebouncedQuery.current) return
      latestDebouncedQuery.current = nextQuery
      setPage(1)
      setLoading(true)
      setError(null)
      setDebouncedQuery(nextQuery)
    }, 350)
    return () => window.clearTimeout(timeout)
  }, [query])

  useEffect(() => {
    const controller = new AbortController()
    personalLoanAccountService.listPage({
      search: debouncedQuery || undefined,
      status: status === 'All accounts' ? undefined : status,
      page,
      limit: pageSize,
    }, controller.signal)
      .then(result => {
        setAccountRows(result.data)
        setTotal(result.total)
      })
      .catch((loadError: unknown) => {
        if (!controller.signal.aborted) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load loan accounts.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [debouncedQuery, page, reloadKey, status])

  useEffect(() => {
    if (!selectedAccountNo) return

    const controller = new AbortController()
    personalLoanAccountService.get(selectedAccountNo, controller.signal)
      .then(account => setSelectedAccount(account))
      .catch((loadError: unknown) => {
        if (!controller.signal.aborted) {
          setDetailError(loadError instanceof Error ? loadError.message : 'Could not load account details.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailLoading(false)
      })
    return () => controller.abort()
  }, [selectedAccountNo, reloadKey])

  const accounts = accountRows

  const totals = useMemo(() => accountRows.reduce((result, account) => ({
    principal: result.principal + account.amount,
    outstanding: result.outstanding + account.due,
    active: result.active + Number(account.status === 'Active'),
    closed: result.closed + Number(account.status === 'Closed'),
  }), { principal: 0, outstanding: 0, active: 0, closed: 0 }), [accountRows])

  async function recordRepayment(input: {
    amount: number
    paymentMethod: 'Cash' | 'Bank transfer' | 'UPI' | 'Cheque'
    reference?: string
    notes?: string
  }) {
    if (!selectedAccount) return
    const updatedAccount = await personalLoanAccountService.recordRepayment(selectedAccount.accountNo, input)
    setSelectedAccount(updatedAccount)
    setLoading(true)
    setError(null)
    setReloadKey(current => current + 1)
  }

  function openAccount(accountNo: string) {
    setSelectedAccount(null)
    setSelectedAccountNo(accountNo)
    setDetailLoading(true)
    setDetailError(null)
  }

  if (selectedAccountNo && detailLoading && !selectedAccount) {
    return <section className="loan-account-loading" role="status">Loading account details…</section>
  }

  if (selectedAccountNo && detailError && !selectedAccount) {
    return (
      <section className="loan-account-load-error" role="alert">
        <p>Could not load this loan account: {detailError}</p>
        <button type="button" onClick={() => {
          setDetailLoading(true)
          setDetailError(null)
          setReloadKey(current => current + 1)
        }}>Retry</button>
        <button type="button" onClick={() => setSelectedAccountNo(null)}>Back to accounts</button>
      </section>
    )
  }

  if (selectedAccount) {
    return (
      <LoanAccountDetails
        account={selectedAccount}
        onBack={() => {
          setSelectedAccount(null)
          setSelectedAccountNo(null)
        }}
        onRecordRepayment={recordRepayment}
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
              Status: account.status,
            })))}
          >
            <Download size={15} /> Export accounts
          </button>
        }
      />

      {error && <div className="loan-account-load-error" role="alert">
        <span>Could not load loan accounts: {error}</span>
        <button type="button" onClick={() => { setError(null); setLoading(true); setReloadKey(current => current + 1) }}>Retry</button>
      </div>}

      <section className="loan-account-summary" aria-label="Loan account portfolio summary">
        <article>
          <span className="loan-account-summary__icon"><Users size={18} aria-hidden="true" /></span>
          <div><span>Total accounts</span><strong>{loading ? '—' : total}</strong><small>Matching search and status</small></div>
        </article>
        <article>
          <span className="loan-account-summary__icon loan-account-summary__icon--active"><BadgeCheck size={18} aria-hidden="true" /></span>
          <div><span>Active accounts</span><strong>{loading ? '—' : totals.active}</strong><small>On this page</small></div>
        </article>
        <article>
          <span className="loan-account-summary__icon loan-account-summary__icon--closed"><BadgeCheck size={18} aria-hidden="true" /></span>
          <div><span>Closed accounts</span><strong>{loading ? '—' : totals.closed}</strong><small>On this page</small></div>
        </article>
        <article>
          <span className="loan-account-summary__icon loan-account-summary__icon--balance"><HandCoins size={18} aria-hidden="true" /></span>
          <div><span>Outstanding balance</span><strong>{loading ? '—' : formatLoanCurrency(totals.outstanding)}</strong><small>Page principal: {formatLoanCurrency(totals.principal)}</small></div>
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
                 if (value === 'All accounts' || value === 'Active' || value === 'Closed') {
                   setStatus(value)
                   setPage(1)
                   setLoading(true)
                   setError(null)
                 }
              }}
            >
              <option>All accounts</option>
              <option>Active</option>
              <option>Closed</option>
            </select>
          </label>
          <span className="loan-account-result-count">{loading ? 'Loading accounts…' : `${accounts.length} of ${total} matching accounts`}</span>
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
                return (
                  <tr key={account.id}>
                    <td>{index + 1}</td>
                    <td><button type="button" className="loan-account-number" onClick={() => openAccount(account.accountNo)} aria-label={`View account ${account.accountNo}`}>{account.accountNo}</button></td>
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
                    <td><span className={`loan-status loan-status--${account.status.toLowerCase()}`}>{account.status}</span></td>
                  </tr>
                )
              })}
              {!accounts.length && !loading && !error && <tr><td colSpan={9} className="loan-account-empty">No loan accounts match your search and filters.</td></tr>}
              {loading && <tr><td colSpan={9} className="loan-account-empty">Loading accounts…</td></tr>}
            </tbody>
          </table>
        </div>
        <nav className="loan-member-list-pagination" aria-label="Loan account pages">
          <span>Page {page} of {Math.max(1, Math.ceil(total / pageSize))}</span>
          <div>
            <button type="button" disabled={loading || page <= 1} onClick={() => { setLoading(true); setError(null); setPage(current => current - 1) }}>Previous</button>
            <button type="button" disabled={loading || page >= Math.ceil(total / pageSize)} onClick={() => { setLoading(true); setError(null); setPage(current => current + 1) }}>Next</button>
          </div>
        </nav>
      </section>
    </div>
  )
}
