import { useMemo, useState } from 'react'
import { Download, Search } from 'lucide-react'
import { LoanPageHeader } from '../../personal/components/LoanPageHeader'
import { formatLoanCurrency, exportLoanCsv } from '../../personal/utils/loanFormatting'
import { demoGroupLoans, demoLoanGroups, type GroupLoanRecord } from '../data/demoLoanGroups'
import GroupLoanAccountDetails, { type GroupLoanPayment } from './GroupLoanAccountDetails'

function addRepaymentPeriods(
  value: string,
  periods: number,
  frequency: GroupLoanRecord['frequency'],
) {
  if (value === '—') return value
  const [year, month, day] = value.split('-').map(Number)
  if (frequency === 'Monthly') {
    const targetMonth = month - 1 + periods
    const targetYear = year + Math.floor(targetMonth / 12)
    const normalizedMonth = ((targetMonth % 12) + 12) % 12
    const lastDay = new Date(targetYear, normalizedMonth + 1, 0).getDate()
    return `${targetYear}-${String(normalizedMonth + 1).padStart(2, '0')}-${String(Math.min(day, lastDay)).padStart(2, '0')}`
  }
  const daysPerPeriod = frequency === 'Weekly' ? 7 : 14
  const date = new Date(year, month - 1, day + daysPerPeriod * periods)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export default function AllGroupLoans({ overdueOnly = false }: { overdueOnly?: boolean }) {
  const [loans, setLoans] = useState(demoGroupLoans)
  const [paymentsByLoan, setPaymentsByLoan] = useState<Record<string, GroupLoanPayment[]>>({})
  const [query, setQuery] = useState('')
  const [branch, setBranch] = useState('All branches')
  const [status, setStatus] = useState(overdueOnly ? 'Overdue' : '')
  const [page, setPage] = useState(1)
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null)
  const rows = useMemo(() => loans.filter(loan => {
    const matchesText = `${loan.id} ${loan.groupId} ${loan.groupName}`.toLowerCase().includes(query.toLowerCase())
    return matchesText && (branch === 'All branches' || loan.branch === branch) && (!status || loan.status === status) && (!overdueOnly || loan.status === 'Overdue')
  }), [branch, loans, overdueOnly, query, status])
  const visibleRows = rows.slice((page - 1) * 5, page * 5)
  const title = overdueOnly ? 'Overdue group loans' : 'All group loans'
  const selectedLoan = loans.find(loan => loan.id === selectedLoanId)

  function recordRepayment(loanId: string, payment: GroupLoanPayment) {
    setLoans(current => current.map(loan => {
      if (loan.id !== loanId) return loan
      const outstanding = Math.max(0, loan.outstanding - payment.amount)
      const coveredPeriods = loan.instalment > 0 ? Math.floor(payment.amount / loan.instalment) : 0
      return {
        ...loan,
        outstanding,
        nextDue: outstanding === 0
          ? '—'
          : coveredPeriods > 0 ? addRepaymentPeriods(loan.nextDue, coveredPeriods, loan.frequency) : loan.nextDue,
        daysOverdue: outstanding === 0 || coveredPeriods > 0 ? 0 : loan.daysOverdue,
        status: outstanding === 0 ? 'Closed' : coveredPeriods > 0 ? 'Active' : loan.status,
      }
    }))
    setPaymentsByLoan(current => ({
      ...current,
      [loanId]: [...(current[loanId] ?? []), payment],
    }))
  }

  if (selectedLoan) {
    return (
      <GroupLoanAccountDetails
        loan={selectedLoan}
        group={demoLoanGroups.find(group => group.id === selectedLoan.groupId)}
        payments={paymentsByLoan[selectedLoan.id] ?? []}
        onBack={() => setSelectedLoanId(null)}
        onRecordRepayment={payment => recordRepayment(selectedLoan.id, payment)}
      />
    )
  }

  return (
    <div className="group-loan-page">
      <LoanPageHeader eyebrow={overdueOnly ? 'GROUP COLLECTIONS' : 'GROUP LOAN PORTFOLIO'} title={title} description={overdueOnly ? 'Track late group instalments and prioritize follow-up.' : 'Review group loan accounts, balances and next repayment dates.'} action={<button className="loan-primary" type="button" onClick={() => exportLoanCsv(overdueOnly ? 'overdue-group-loans.csv' : 'group-loans.csv', rows.map(row => ({ GroupLoanAccount: row.id, Group: row.groupName, Branch: row.branch, Principal: row.principal, Outstanding: row.outstanding, Status: row.status })))}><Download size={15} /> Export CSV</button>} />
      <section className={`group-loan-portfolio-summary${overdueOnly ? ' is-overdue' : ''}`}>
        <article><span>{overdueOnly ? 'Overdue accounts' : 'Total accounts'}</span><strong>{overdueOnly ? loans.filter(loan => loan.status === 'Overdue').length : loans.length}</strong></article>
        <article><span>{overdueOnly ? 'Total overdue' : 'Active accounts'}</span><strong>{overdueOnly ? formatLoanCurrency(loans.filter(loan => loan.status === 'Overdue').reduce((sum, loan) => sum + loan.instalment, 0)) : loans.filter(loan => loan.status === 'Active').length}</strong></article>
        <article><span>{overdueOnly ? '5+ days overdue' : 'Portfolio outstanding'}</span><strong>{overdueOnly ? loans.filter(loan => loan.daysOverdue >= 5).length : formatLoanCurrency(loans.reduce((sum, loan) => sum + loan.outstanding, 0))}</strong></article>
      </section>
      <section className="loan-table-panel group-loan-list-panel">
        <div className="loan-toolbar">
          <label className="loan-search"><Search size={15} /><input value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} placeholder="Search group name, group ID or loan account" /></label>
          <label><span>Branch</span><select value={branch} onChange={event => { setBranch(event.target.value); setPage(1) }}>
            <option>All branches</option>
            {[...new Set(loans.map(loan => loan.branch).filter(Boolean))].map(branchName =>
              <option key={branchName}>{branchName}</option>,
            )}
          </select></label>
          {!overdueOnly && <label><span>Status</span><select value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}><option value="">All statuses</option><option>Active</option><option>Overdue</option><option>Closed</option></select></label>}
        </div>
        <div className="loan-table-scroll">
          <table className="loan-table">
            <thead><tr><th>Group loan account</th><th>Group</th><th>Branch</th><th>Principal</th><th>Outstanding</th><th>Instalment</th><th>Next due date</th>{overdueOnly && <th>Days overdue</th>}<th>Status</th></tr></thead>
            <tbody>{visibleRows.map(loan => <tr key={loan.id}>
              <td><button type="button" className="loan-account-number" onClick={() => setSelectedLoanId(loan.id)} aria-label={`View group loan account ${loan.id}`}>{loan.id}</button><small>{loan.groupId}</small></td>
              <td>{loan.groupName}</td>
              <td>{loan.branch}</td>
              <td>{formatLoanCurrency(loan.principal)}</td>
              <td>{formatLoanCurrency(loan.outstanding)}</td>
              <td>{formatLoanCurrency(loan.instalment)} <small>{loan.frequency}</small></td>
              <td>{loan.nextDue}</td>
              {overdueOnly && <td className="group-loan-overdue-days">{loan.daysOverdue} days</td>}
              <td><span className={`group-loan-status group-loan-status--${loan.status.toLowerCase()}`}>{loan.status}</span></td>
            </tr>)}</tbody>
          </table>
          {!visibleRows.length && <div className="loan-empty"><Search size={23} /><strong>No group loans found</strong><span>Adjust your search or filters.</span></div>}
        </div>
        <footer className="loan-table-footer"><span>{rows.length} accounts</span><div><button type="button" disabled={page === 1} onClick={() => setPage(current => current - 1)}>Previous</button><b>{page}</b><button type="button" disabled={page * 5 >= rows.length} onClick={() => setPage(current => current + 1)}>Next</button></div></footer>
      </section>
    </div>
  )
}
