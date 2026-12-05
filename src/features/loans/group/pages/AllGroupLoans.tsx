import { useMemo, useState } from 'react'
import { Download, Search } from 'lucide-react'
import { LoanPageHeader } from '../../personal/components/LoanPageHeader'
import { formatLoanCurrency, exportLoanCsv } from '../../personal/utils/loanFormatting'
import { demoGroupLoans } from '../data/demoLoanGroups'

export default function AllGroupLoans({ overdueOnly = false }: { overdueOnly?: boolean }) {
  const [query, setQuery] = useState('')
  const [branch, setBranch] = useState('All branches')
  const [status, setStatus] = useState(overdueOnly ? 'Overdue' : '')
  const [page, setPage] = useState(1)
  const rows = useMemo(() => demoGroupLoans.filter(loan => {
    const matchesText = `${loan.id} ${loan.groupId} ${loan.groupName}`.toLowerCase().includes(query.toLowerCase())
    return matchesText && (branch === 'All branches' || loan.branch === branch) && (!status || loan.status === status) && (!overdueOnly || loan.status === 'Overdue')
  }), [branch, overdueOnly, query, status])
  const visibleRows = rows.slice((page - 1) * 5, page * 5)
  const title = overdueOnly ? 'Overdue group loans' : 'All group loans'

  return (
    <div className="group-loan-page">
      <LoanPageHeader eyebrow={overdueOnly ? 'GROUP COLLECTIONS' : 'GROUP LOAN PORTFOLIO'} title={title} description={overdueOnly ? 'Track late group instalments and prioritize follow-up.' : 'Review group loan accounts, balances and next repayment dates.'} action={<button className="loan-primary" type="button" onClick={() => exportLoanCsv(overdueOnly ? 'overdue-group-loans.csv' : 'group-loans.csv', rows.map(row => ({ LoanID: row.id, Group: row.groupName, Branch: row.branch, Principal: row.principal, Outstanding: row.outstanding, Status: row.status })))}><Download size={15} /> Export CSV</button>} />
      <section className={`group-loan-portfolio-summary${overdueOnly ? ' is-overdue' : ''}`}>
        <article><span>{overdueOnly ? 'Overdue accounts' : 'Total accounts'}</span><strong>{overdueOnly ? demoGroupLoans.filter(loan => loan.status === 'Overdue').length : demoGroupLoans.length}</strong></article>
        <article><span>{overdueOnly ? 'Total overdue' : 'Active accounts'}</span><strong>{overdueOnly ? formatLoanCurrency(demoGroupLoans.filter(loan => loan.status === 'Overdue').reduce((sum, loan) => sum + loan.instalment, 0)) : demoGroupLoans.filter(loan => loan.status === 'Active').length}</strong></article>
        <article><span>{overdueOnly ? '5+ days overdue' : 'Portfolio outstanding'}</span><strong>{overdueOnly ? demoGroupLoans.filter(loan => loan.daysOverdue >= 5).length : formatLoanCurrency(demoGroupLoans.reduce((sum, loan) => sum + loan.outstanding, 0))}</strong></article>
      </section>
      <section className="loan-table-panel group-loan-list-panel">
        <div className="loan-toolbar">
          <label className="loan-search"><Search size={15} /><input value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} placeholder="Search group name, group ID or loan account" /></label>
          <label><span>Branch</span><select value={branch} onChange={event => { setBranch(event.target.value); setPage(1) }}><option>All branches</option><option>Main Branch</option><option>North Branch</option><option>South Branch</option><option>East Branch</option></select></label>
          {!overdueOnly && <label><span>Status</span><select value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}><option value="">All statuses</option><option>Active</option><option>Overdue</option><option>Closed</option></select></label>}
        </div>
        <div className="loan-table-scroll">
          <table className="loan-table">
            <thead><tr><th>Group loan ID</th><th>Group</th><th>Branch</th><th>Principal</th><th>Outstanding</th><th>Instalment</th><th>Next due date</th>{overdueOnly && <th>Days overdue</th>}<th>Status</th></tr></thead>
            <tbody>{visibleRows.map(loan => <tr key={loan.id}>
              <td><b>{loan.id}</b><small>{loan.groupId}</small></td>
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
