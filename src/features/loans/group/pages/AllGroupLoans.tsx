import { useEffect, useMemo, useState } from 'react'
import { Download, Search } from 'lucide-react'
import { LoanPageHeader } from '../../personal/components/LoanPageHeader'
import { formatLoanCurrency, exportLoanCsv } from '../../personal/utils/loanFormatting'
import type { GroupLoanRecord, LoanGroup } from '../data/groupLoanTypes'
import groupLoanService from '../services/groupLoanService'
import GroupLoanAccountDetails, {
  type GroupLoanPayment,
  type GroupLoanRepaymentSubmission,
} from './GroupLoanAccountDetails'

export default function AllGroupLoans({ overdueOnly = false }: { overdueOnly?: boolean }) {
  const [loans, setLoans] = useState<GroupLoanRecord[]>([])
  const [groups, setGroups] = useState<LoanGroup[]>([])
  const [paymentsByLoan, setPaymentsByLoan] = useState<Record<string, GroupLoanPayment[]>>({})
  const [query, setQuery] = useState('')
  const [branch, setBranch] = useState('All branches')
  const [status, setStatus] = useState(overdueOnly ? 'Overdue' : '')
  const [page, setPage] = useState(1)
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      groupLoanService.listAccounts(overdueOnly, controller.signal),
      groupLoanService.listGroups(controller.signal),
    ]).then(([accountRows, groupRows]) => {
      if (controller.signal.aborted) return
      setLoans(accountRows)
      setGroups(groupRows)
      setLoadError(null)
    }).catch(error => {
      if (!controller.signal.aborted) {
        setLoadError(error instanceof Error ? error.message : 'Could not load group loans.')
      }
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [overdueOnly])

  const rows = useMemo(() => loans.filter(loan => {
    const matchesText = `${loan.id} ${loan.groupId} ${loan.groupName}`.toLowerCase().includes(query.toLowerCase())
    return matchesText
      && (branch === 'All branches' || loan.branch === branch)
      && (!status || loan.status === status)
      && (!overdueOnly || loan.status === 'Overdue')
  }), [branch, loans, overdueOnly, query, status])
  const visibleRows = rows.slice((page - 1) * 5, page * 5)
  const title = overdueOnly ? 'Overdue group loans' : 'All group loans'
  const selectedLoan = loans.find(loan => loan.id === selectedLoanId)

  async function openLoan(loanId: string) {
    setSelectedLoanId(loanId)
    try {
      const result = await groupLoanService.getAccount(loanId)
      setLoans(current => current.map(loan => loan.id === loanId ? {
        ...loan,
        principal: result.account.principal,
        outstanding: result.account.outstanding,
        instalment: result.account.instalment,
        nextDue: result.account.nextDue,
        daysOverdue: result.account.daysOverdue,
        status: result.account.status,
        memberAllocations: result.account.memberAllocations,
      } : loan))
      setPaymentsByLoan(current => ({
        ...current,
        [loanId]: result.account.transactions.map(transaction => ({
          id: transaction.id,
          date: transaction.date.slice(0, 10),
          amount: transaction.amount,
          paymentMethod: transaction.paymentMethod as GroupLoanPayment['paymentMethod'],
          reference: transaction.reference ?? undefined,
          principalAllocated: transaction.principalAllocated,
          interestAllocated: transaction.interestAllocated,
        })),
      }))
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Could not load the group loan account.')
      setSelectedLoanId(null)
    }
  }

  async function recordRepayment(loanId: string, payment: GroupLoanRepaymentSubmission) {
    const account = await groupLoanService.recordRepayment(loanId, {
      amount: payment.amount,
      paymentMethod: payment.paymentMethod,
      reference: payment.reference,
      idempotencyKey: payment.idempotencyKey,
    })
    setLoans(current => current.map(loan => loan.id === loanId ? {
      ...loan,
      principal: account.principal,
      outstanding: account.outstanding,
      instalment: account.instalment,
      nextDue: account.nextDue,
      daysOverdue: account.daysOverdue,
      status: account.status,
    } : loan))
    setPaymentsByLoan(current => ({
      ...current,
      [loanId]: account.transactions.map(transaction => ({
        id: transaction.id,
        date: transaction.date.slice(0, 10),
        amount: transaction.amount,
        paymentMethod: transaction.paymentMethod as GroupLoanPayment['paymentMethod'],
        reference: transaction.reference ?? undefined,
        principalAllocated: transaction.principalAllocated,
        interestAllocated: transaction.interestAllocated,
      })),
    }))
  }

  if (selectedLoan) {
    return (
      <GroupLoanAccountDetails
        loan={selectedLoan}
        group={groups.find(group => group.id === selectedLoan.groupId)}
        payments={paymentsByLoan[selectedLoan.id] ?? []}
        onBack={() => setSelectedLoanId(null)}
        onRecordRepayment={payment => recordRepayment(selectedLoan.id, payment)}
      />
    )
  }

  if (loading) return <div className="loan-empty"><strong>Loading group loans…</strong></div>
  if (loadError) return <div className="loan-empty" role="alert"><strong>{loadError}</strong></div>

  return (
    <div className="group-loan-page">
      <LoanPageHeader
        eyebrow={overdueOnly ? 'GROUP COLLECTIONS' : 'GROUP LOAN PORTFOLIO'}
        title={title}
        description={overdueOnly ? 'Track late group instalments and prioritize follow-up.' : 'Review group loan accounts, balances and next repayment dates.'}
        action={<button className="loan-primary" type="button" onClick={() => exportLoanCsv(overdueOnly ? 'overdue-group-loans.csv' : 'group-loans.csv', rows.map(row => ({ GroupLoanAccount: row.id, Group: row.groupName, Branch: row.branch, Principal: row.principal, Outstanding: row.outstanding, Status: row.status })))}><Download size={15} /> Export CSV</button>}
      />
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
            {[...new Set(loans.map(loan => loan.branch).filter(Boolean))].map(branchName => <option key={branchName}>{branchName}</option>)}
          </select></label>
          {!overdueOnly && <label><span>Status</span><select value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}><option value="">All statuses</option><option>Active</option><option>Overdue</option><option>Closed</option></select></label>}
        </div>
        <div className="loan-table-scroll">
          <table className="loan-table">
            <thead><tr><th>Group loan account</th><th>Group</th><th>Branch</th><th>Principal</th><th>Outstanding</th><th>Instalment</th><th>Next due date</th>{overdueOnly && <th>Days overdue</th>}<th>Status</th></tr></thead>
            <tbody>{visibleRows.map(loan => (
              <tr key={loan.id}>
                <td><button type="button" className="loan-account-number" onClick={() => void openLoan(loan.id)}>{loan.id}</button><small>{loan.groupId}</small></td>
                <td>{loan.groupName}</td>
                <td>{loan.branch}</td>
                <td>{formatLoanCurrency(loan.principal)}</td>
                <td>{formatLoanCurrency(loan.outstanding)}</td>
                <td>{formatLoanCurrency(loan.instalment)} <small>{loan.frequency}</small></td>
                <td>{loan.nextDue}</td>
                {overdueOnly && <td className="group-loan-overdue-days">{loan.daysOverdue} days</td>}
                <td><span className={`group-loan-status group-loan-status--${loan.status.toLowerCase()}`}>{loan.status}</span></td>
              </tr>
            ))}</tbody>
          </table>
          {!visibleRows.length && <div className="loan-empty"><Search size={23} /><strong>No group loans found</strong><span>Create or disburse a group loan to populate this view.</span></div>}
        </div>
        <footer className="loan-table-footer"><span>{rows.length} accounts</span><div><button type="button" disabled={page === 1} onClick={() => setPage(current => current - 1)}>Previous</button><b>{page}</b><button type="button" disabled={page * 5 >= rows.length} onClick={() => setPage(current => current + 1)}>Next</button></div></footer>
      </section>
    </div>
  )
}
