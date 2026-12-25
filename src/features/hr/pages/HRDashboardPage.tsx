import { useMemo } from 'react'
import { ArrowRight, Building2, CircleCheck, UserRoundPlus, UserRoundMinus, Users } from 'lucide-react'
import type { EmployeeDirectoryRecord } from '../types'

function formatDate(value: string) {
  if (!value) return '—'
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

type Props = {
  employees: EmployeeDirectoryRecord[]
  loading: boolean
  error: string
  onViewProfile: (employee: EmployeeDirectoryRecord) => void
  onDirectory: () => void
  onAddEmployee?: () => void
}

export default function HRDashboardPage({ employees, loading, error, onViewProfile, onDirectory, onAddEmployee }: Props) {
  const activeEmployees = employees.filter(employee => employee.status === 'active')
  const branchCounts = useMemo(() => {
    const counts = new Map<string, number>()
    employees.forEach(employee => {
      const branchName = employee.branchName || 'Unassigned'
      counts.set(branchName, (counts.get(branchName) ?? 0) + 1)
    })
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [employees])
  const recentJoiners = useMemo(
    () => [...employees]
      .filter(employee => employee.joiningDate)
      .sort((a, b) => b.joiningDate.localeCompare(a.joiningDate))
      .slice(0, 6),
    [employees],
  )

  const largestBranch = branchCounts[0]?.[1] || 1
  const activeShare = employees.length ? Math.round(activeEmployees.length / employees.length * 100) : 0
  const metrics = [
    { label: 'Total employees', value: employees.length, icon: <Users size={17} />, note: 'Employee accounts' },
    { label: 'Active employees', value: activeEmployees.length, icon: <CircleCheck size={17} />, note: 'Can sign in' },
    { label: 'Inactive employees', value: employees.length - activeEmployees.length, icon: <UserRoundMinus size={17} />, note: 'Access disabled' },
    { label: 'Branches', value: branchCounts.filter(([name]) => name !== 'Unassigned').length, icon: <Building2 size={17} />, note: 'Assigned locations' },
  ]

  return (
    <main className="hr-page">
      <header className="hr-page-header">
        <div>
          <p>PEOPLE OPERATIONS</p>
          <h1>HR Dashboard</h1>
          <span>Current employee accounts, branch assignments, and recent joiners.</span>
        </div>
        {onAddEmployee && <button type="button" className="hr-hero-action" onClick={onAddEmployee}><UserRoundPlus size={16} /> Add employee</button>}
      </header>

      {error && <div role="alert" className="hr-form-error">{error}</div>}
      <section className="hr-metrics" aria-label="Employee summary">
        {metrics.map(metric => (
          <article className="hr-metric" key={metric.label}>
            <span className="hr-metric__icon">{metric.icon}</span>
            <div><span>{metric.label}</span><strong>{loading ? '—' : metric.value}</strong></div>
            <small>{metric.note}</small>
          </article>
        ))}
      </section>

      <section className="hr-charts">
        <article className="hr-card hr-dashboard-chart">
          <header><h2><Building2 size={15} /> Employees by branch</h2><span className="hr-chart-caption">Headcount</span></header>
          {loading ? <p>Loading employee records…</p> : branchCounts.length ? (
            <>
            <div className="hr-active-share">
              <strong style={{ background: `conic-gradient(var(--hr-teal) ${activeShare}%, var(--line) 0)` }}><span>{activeShare}%</span></strong>
              <div><b>Active workforce</b><span>{activeEmployees.length} of {employees.length} employee accounts</span></div>
            </div>
            <div className="hr-horizontal-bars">
              {branchCounts.map(([branch, count]) => (
                <div className="hr-horizontal-bar" key={branch}>
                  <span>{branch}</span><div><i style={{ width: `${(count / largestBranch) * 100}%` }} /></div><strong>{count}</strong>
                </div>
              ))}
            </div>
            </>
          ) : <p>No employee records found.</p>}
        </article>

        <article className="hr-card hr-dashboard-chart">
          <header><h2><UserRoundPlus size={15} /> Recent joiners</h2><button className="hr-inline-action" type="button" onClick={onDirectory}>View all <ArrowRight size={14} /></button></header>
          {loading ? <p>Loading employee records…</p> : recentJoiners.length ? (
            <ul className="hr-dashboard-list">
              {recentJoiners.map(employee => (
                <li key={employee.id}>
                  <button type="button" onClick={() => onViewProfile(employee)}>
                    <span className="hr-list-icon">{employee.firstName[0]}{employee.lastName[0]}</span>
                    <span><strong>{employee.firstName} {employee.lastName}</strong>
                      <small>{employee.designation || '—'} · {employee.branchName || 'Unassigned'}</small>
                    </span>
                    <time>{formatDate(employee.joiningDate)}</time>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p>No join dates have been recorded.</p>}
        </article>
      </section>
    </main>
  )
}
