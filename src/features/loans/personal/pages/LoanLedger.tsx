import { useMemo, useState } from 'react'
import { Banknote, Clock3, Download, HandCoins, Search, TrendingUp, Users } from 'lucide-react'
import { LoanPageHeader } from '../components/LoanPageHeader'
import { demoPersonalLoanLedger } from '../data/demoPersonalLoanLedger'
import { exportLoanCsv, formatLoanCurrency } from '../utils/loanFormatting'

const numberFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })

function formatLedgerDate(date: string) {
  const [year, month, day] = date.split('-')
  return `${day}-${month}-${year}`
}

export default function LoanLedger() {
  const [query, setQuery] = useState('')
  const rows = useMemo(() => {
    const searchTerm = query.trim().toLowerCase()
    if (!searchTerm) return demoPersonalLoanLedger
    return demoPersonalLoanLedger.filter(row =>
      `${row.accountNo} ${row.customerName}`.toLowerCase().includes(searchTerm),
    )
  }, [query])

  const totals = useMemo(() => rows.reduce((result, row) => ({
    amount: result.amount + row.amount,
    interest: result.interest + row.interest,
    payable: result.payable + row.payable,
    payment: result.payment + row.payment,
    due: result.due + row.due,
  }), { amount: 0, interest: 0, payable: 0, payment: 0, due: 0 }), [rows])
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
            onClick={() => exportLoanCsv('personal-loan-ledger.csv', rows.map(row => ({
              AccountNo: row.accountNo,
              CustomerName: row.customerName,
              LoanDate: row.loanDate,
              Amount: row.amount,
              Interest: row.interest,
              Payable: row.payable,
              Payment: row.payment,
              Due: row.due,
            })))}
            disabled={!rows.length}
          >
            <Download size={15} /> Export CSV
          </button>
        }
      />
      <div className="loan-ledger-demo-notice" role="note">
        DEMO DATA: sample accounts only. Total profit shows interest added to loans; expenses are not deducted.
      </div>
      <section className="loan-ledger-summary" aria-label="Loan ledger totals">
        <article className="loan-ledger-summary__accounts">
          <span className="loan-ledger-summary__icon"><Users size={18} aria-hidden="true" /></span>
          <div><span>Total accounts</span><strong>{numberFormat.format(rows.length)}</strong><small>Matching the current search</small></div>
        </article>
        <article className="loan-ledger-summary__amount">
          <span className="loan-ledger-summary__icon"><HandCoins size={18} aria-hidden="true" /></span>
          <div><span>Loan amount given</span><strong>{formatLoanCurrency(totals.amount)}</strong><small>Total loan amount</small></div>
        </article>
        <article className="loan-ledger-summary__profit">
          <span className="loan-ledger-summary__icon"><TrendingUp size={18} aria-hidden="true" /></span>
          <div><span>Total profit (interest)</span><strong>{formatLoanCurrency(totals.interest)}</strong><small>Interest only; costs not deducted</small></div>
        </article>
        <article className="loan-ledger-summary__paid">
          <span className="loan-ledger-summary__icon"><Banknote size={18} aria-hidden="true" /></span>
          <div><span>Paid back</span><strong>{formatLoanCurrency(totals.payment)}</strong><small>Payments received</small></div>
        </article>
        <article className="loan-ledger-summary__due">
          <span className="loan-ledger-summary__icon"><Clock3 size={18} aria-hidden="true" /></span>
          <div><span>Still to pay</span><strong>{formatLoanCurrency(totals.due)}</strong><small>Amount left to collect</small></div>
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
          <span>{rows.length} of {demoPersonalLoanLedger.length} accounts</span>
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
              {rows.map((row, index) => (
                <tr key={row.accountNo}>
                  <td>{index + 1}</td>
                  <td><b>{row.accountNo}</b></td>
                  <td className="loan-ledger-customer">{row.customerName}</td>
                  <td>{formatLedgerDate(row.loanDate)}</td>
                  <td>{numberFormat.format(row.amount)}</td>
                  <td>{numberFormat.format(row.interest)}</td>
                  <td>{numberFormat.format(row.payable)}</td>
                  <td>{numberFormat.format(row.payment)}</td>
                  <td className={row.due ? 'loan-ledger-due' : 'loan-positive'}>{numberFormat.format(row.due)}</td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={9} className="loan-ledger-empty">No ledger accounts match your search.</td></tr>}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr>
                  <th colSpan={3} scope="row">TOTAL FOR {rows.length} ACCOUNTS</th>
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
      </section>
    </div>
  )
}
