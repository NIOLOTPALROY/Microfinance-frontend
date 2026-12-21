import {
  ArrowRight,
  CircleAlert,
  HandCoins,
  UsersRound,
  Wallet,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatLoanCurrency } from '../../personal/utils/loanFormatting'
import type { GroupLoanRecord, LoanGroup } from '../data/groupLoanTypes'
import groupLoanService from '../services/groupLoanService'

type Props = {
  groups: LoanGroup[]
  onNavigate: (label: string) => void
}

export default function GroupLoanDashboard({ groups, onNavigate }: Props) {
  const [loans, setLoans] = useState<GroupLoanRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError(null)
    groupLoanService.listAccounts(false, controller.signal)
      .then(rows => {
        if (!controller.signal.aborted) setLoans(rows)
      })
      .catch(error => {
        if (!controller.signal.aborted) setLoadError(error instanceof Error ? error.message : 'Could not load group loans.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  const activeLoans = loans.filter(loan => loan.status !== 'Closed')
  const overdueLoans = loans.filter(loan => loan.status === 'Overdue')
  const outstanding = activeLoans.reduce((total, loan) => total + loan.outstanding, 0)
  const overdueAmount = overdueLoans.reduce((total, loan) => total + loan.instalment, 0)
  const memberCount = groups.reduce((total, group) => total + group.members.length, 0)
  const eligibleGroupCount = groups.filter(group => group.status === 'Eligible').length

  if (loadError) {
    return <div className="loan-empty" role="alert"><strong>{loadError}</strong></div>
  }

  const metrics = [
    {
      label: 'Groups formed',
      value: groups.length.toLocaleString('en-IN'),
      detail: `${eligibleGroupCount} eligible for lending`,
      icon: UsersRound,
      tone: 'blue',
    },
    {
      label: 'Group members',
      value: memberCount.toLocaleString('en-IN'),
      detail: 'Across all registered groups',
      icon: UsersRound,
      tone: 'teal',
    },
    {
      label: 'Active loan accounts',
      value: activeLoans.length.toLocaleString('en-IN'),
      detail: `${overdueLoans.length} account${overdueLoans.length === 1 ? '' : 's'} overdue`,
      icon: HandCoins,
      tone: 'blue',
    },
    {
      label: 'Portfolio outstanding',
      value: formatLoanCurrency(outstanding),
      detail: 'Outstanding on open accounts',
      icon: Wallet,
      tone: 'teal',
    },
  ]

  return (
    <div className="group-loan-page group-loan-dashboard">
      <header className="group-dashboard-hero">
        <div>
          <span>GROUP LENDING</span>
          <h1>Group Loan Dashboard</h1>
          <p>Monitor group membership, active loans and repayment progress.</p>
        </div>
        <span className="group-dashboard-hero__scope">
          <UsersRound size={15} aria-hidden="true" /> Group loan portfolio
        </span>
      </header>

      <section className="group-dashboard-metrics" aria-label="Group loan portfolio metrics">
        {metrics.map(({ label, value, detail, icon: Icon, tone }) => (
          <article className="group-dashboard-metric" key={label}>
            <span className={`group-dashboard-metric__icon group-dashboard-metric__icon--${tone}`}>
              <Icon size={18} aria-hidden="true" />
            </span>
            <small>{label}</small>
            <strong>{value}</strong>
            <span className="group-dashboard-metric__detail">{detail}</span>
          </article>
        ))}
      </section>

      <section className="group-dashboard-quick-links" aria-label="Group loan actions">
        <button type="button" onClick={() => onNavigate('Group Loan Application')}>
          <HandCoins size={19} aria-hidden="true" />
          <span>
            <strong>New group loan application</strong>
            <small>{eligibleGroupCount} eligible groups ready to apply</small>
          </span>
          <ArrowRight size={17} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => onNavigate('Overdue Group Loans')}>
          <CircleAlert size={19} aria-hidden="true" />
          <span>
            <strong>Review overdue repayments</strong>
            <small>{overdueLoans.length} overdue · {formatLoanCurrency(overdueAmount)}</small>
          </span>
          <ArrowRight size={17} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => onNavigate('View Group')}>
          <UsersRound size={19} aria-hidden="true" />
          <span>
            <strong>View group directory</strong>
            <small>{memberCount} members across {groups.length} groups</small>
          </span>
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </section>

      <section className="group-dashboard-table-card">
        <header className="group-dashboard-table-heading">
          <div>
            <h2>Group loan accounts</h2>
            <p>Loan balances and repayment status across groups</p>
          </div>
          <button type="button" onClick={() => onNavigate('All Group Loans')}>
            View all accounts <ArrowRight size={14} aria-hidden="true" />
          </button>
        </header>
        <div className="group-dashboard-table-scroll">
          <table className="loan-table">
            <thead>
              <tr><th>Loan account</th><th>Group</th><th>Branch</th><th>Principal</th><th>Outstanding</th><th>Next due</th><th>Status</th></tr>
            </thead>
            <tbody>
              {loans.map(loan => (
                <tr key={loan.id}>
                  <td><b>{loan.id}</b></td>
                  <td>{loan.groupName}</td>
                  <td>{loan.branch}</td>
                  <td>{formatLoanCurrency(loan.principal)}</td>
                  <td>{formatLoanCurrency(loan.outstanding)}</td>
                  <td>{loan.nextDue}</td>
                  <td><span className={`group-loan-status group-loan-status--${loan.status.toLowerCase()}`}>{loan.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <footer className="group-dashboard-table-footer">
          <span>{loading ? 'Loading…' : `${loans.length} group loan accounts`}</span>
          <span>{activeLoans.length} open · {overdueLoans.length} overdue</span>
        </footer>
      </section>
    </div>
  )
}
