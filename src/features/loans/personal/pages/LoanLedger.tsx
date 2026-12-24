import { useEffect, useMemo, useRef, useState } from 'react'
import { Banknote, Clock3, Download, HandCoins, Search, TrendingUp, Users } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { LoanPageHeader } from '../components/LoanPageHeader'
import personalLoanAccountService, { type LoanAccountSummary } from '../services/personalLoanAccountService'
import { exportLoanCsv, formatLoanCurrency } from '../utils/loanFormatting'

const numberFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

function formatLedgerDate(date: string) {
  const [year, month, day] = date.split('-')
  return `${day}-${month}-${year}`
}

export default function LoanLedger() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [rows, setRows] = useState<LoanAccountSummary[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const pageSize = 25
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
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
      page,
      limit: pageSize,
    }, controller.signal)
      .then(result => {
        setRows(result.data)
        setTotal(result.total)
      })
      .catch((loadError: unknown) => {
        if (!controller.signal.aborted) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load the loan ledger.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [debouncedQuery, page, reloadKey])

  const filteredRows = rows

  const totals = useMemo(() => filteredRows.reduce((result, row) => ({
    amount: result.amount + row.amount,
    interest: result.interest + row.interest,
    payable: result.payable + row.payable,
    payment: result.payment + row.payment,
    due: result.due + row.due,
  }), { amount: 0, interest: 0, payable: 0, payment: 0, due: 0 }), [filteredRows])
  const recoveryRate = totals.payable ? (totals.payment / totals.payable) * 100 : 0

  return (
    <div className="loan-ledger-page">
      <LoanPageHeader
        eyebrow="PORTFOLIO OVERVIEW"
        title="Loan Ledger"
        description="See the loan amount, interest, money paid back and amount still due for each account."
        action={
          <button
            className="loan-primary"
            type="button"
            onClick={() => exportLoanCsv('personal-loan-ledger.csv', filteredRows.map(row => ({
              AccountNo: row.accountNo,
              CustomerName: row.customerName,
              LoanDate: row.loanDate,
              Amount: row.amount,
              Interest: row.interest,
              Payable: row.payable,
              Payment: row.payment,
              Due: row.due,
            })))}
            disabled={!filteredRows.length}
          >
            <Download size={15} /> Export CSV
          </button>
        }
      />
      {error && <div className="loan-account-load-error" role="alert">
        <span>Could not load the loan ledger: {error}</span>
        <button type="button" onClick={() => { setError(null); setLoading(true); setReloadKey(current => current + 1) }}>Retry</button>
      </div>}
      <section className="loan-ledger-summary" aria-label="Loan ledger totals">
        <article className="loan-ledger-summary__accounts">
          <span className="loan-ledger-summary__icon"><Users size={18} aria-hidden="true" /></span>
          <div><span>Total accounts</span><strong>{loading ? '—' : numberFormat.format(total)}</strong><small>Matching the current search</small></div>
        </article>
        <article className="loan-ledger-summary__amount">
          <span className="loan-ledger-summary__icon"><HandCoins size={18} aria-hidden="true" /></span>
          <div><span>Loan amount given</span><strong>{loading ? '—' : formatLoanCurrency(totals.amount)}</strong><small>Current page</small></div>
        </article>
        <article className="loan-ledger-summary__profit">
          <span className="loan-ledger-summary__icon"><TrendingUp size={18} aria-hidden="true" /></span>
          <div><span>Total profit (interest)</span><strong>{loading ? '—' : formatLoanCurrency(totals.interest)}</strong><small>Current page; costs not deducted</small></div>
        </article>
        <article className="loan-ledger-summary__paid">
          <span className="loan-ledger-summary__icon"><Banknote size={18} aria-hidden="true" /></span>
          <div><span>Paid back</span><strong>{loading ? '—' : formatLoanCurrency(totals.payment)}</strong><small>Current page</small></div>
        </article>
        <article className="loan-ledger-summary__due">
          <span className="loan-ledger-summary__icon"><Clock3 size={18} aria-hidden="true" /></span>
          <div><span>Still to pay</span><strong>{loading ? '—' : formatLoanCurrency(totals.due)}</strong><small>Current page</small></div>
        </article>
      </section>
      <section className="loan-table-panel loan-ledger-panel" aria-label="Personal loan ledger">
        <div className="loan-ledger-toolbar">
          <label className="loan-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Search account number or customer"
              aria-label="Search account number or customer"
            />
          </label>
          <span>{loading ? 'Loading accounts…' : `${filteredRows.length} of ${total} matching accounts`}</span>
        </div>
        <div className="loan-table-scroll loan-ledger-table-scroll">
          <table className="loan-table loan-ledger-table">
            <caption className="loan-ledger-sr-only">Personal loan ledger with loan amounts, interest, payments, and due balances</caption>
            <thead>
              <tr>
                <th scope="col">No.</th>
                <th scope="col">Account no.</th>
                <th scope="col">Customer</th>
                <th scope="col">Loan date</th>
                <th scope="col">Loan amount</th>
                <th scope="col">Interest</th>
                <th scope="col">Total to repay</th>
                <th scope="col">Paid so far</th>
                <th scope="col">Left to pay</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row, index) => (
                <tr key={row.id}>
                  <td>{index + 1}</td>
                  <td>
                    <button
                      className="loan-ledger-account-link"
                      type="button"
                      onClick={() => navigate('/emi/payment-entry', { state: { loanAccount: row } })}
                      aria-label={`Open EMI payment for loan account ${row.accountNo}`}
                    >
                      {row.accountNo}
                    </button>
                  </td>
                  <td className="loan-ledger-customer">{row.customerName}</td>
                  <td>{formatLedgerDate(row.loanDate)}</td>
                  <td>{numberFormat.format(row.amount)}</td>
                  <td>{numberFormat.format(row.interest)}</td>
                  <td>{numberFormat.format(row.payable)}</td>
                  <td>{numberFormat.format(row.payment)}</td>
                  <td className={row.due ? 'loan-ledger-due' : 'loan-positive'}>{numberFormat.format(row.due)}</td>
                </tr>
              ))}
              {!filteredRows.length && !loading && !error && <tr><td colSpan={9} className="loan-ledger-empty">No ledger accounts match your search.</td></tr>}
              {loading && <tr><td colSpan={9} className="loan-ledger-empty">Loading accounts…</td></tr>}
            </tbody>
            {filteredRows.length > 0 && (
              <tfoot>
                <tr>
                  <th colSpan={3} scope="row">TOTAL FOR {filteredRows.length} ACCOUNTS</th>
                  <td>Paid: {recoveryRate.toFixed(1)}%</td>
                  <td>{numberFormat.format(totals.amount)}</td>
                  <td>{numberFormat.format(totals.interest)}</td>
                  <td>{numberFormat.format(totals.payable)}</td>
                  <td>{numberFormat.format(totals.payment)}</td>
                  <td>{numberFormat.format(totals.due)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        <nav className="loan-member-list-pagination" aria-label="Loan ledger pages">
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
