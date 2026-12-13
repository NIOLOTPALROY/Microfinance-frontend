import { useMemo } from 'react'
import { Building2, CircleCheck, UserRoundPlus, Users } from 'lucide-react'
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
}

export default function HRDashboardPage({ employees, loading }: Props) {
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

  const metrics = [
    { label: 'Total employees', value: employees.length, icon: <Users size={17} />, note: 'Employee accounts' },
    { label: 'Active employees', value: activeEmployees.length, icon: <CircleCheck size={17} />, note: 'Can sign in' },
    { label: 'Inactive employees', value: employees.length - activeEmployees.length, icon: <Users size={17} />, note: 'Access disabled' },
    { label: 'Branches', value: branchCounts.length, icon: <Building2 size={17} />, note: 'Assigned locations' },
  ]

  return (
    <main className="hr-page">
      <header className="hr-page-header">
        <div>
          <p>PEOPLE OPERATIONS</p>
          <h1>HR Dashboard</h1>
          <span>Current employee accounts, branch assignments, and recent joiners.</span>
        </div>
        <span className="hr-page-header__tag"><CircleCheck size={15} /> LIVE DATA</span>
      </header>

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
            <div className="hr-horizontal-bars">
              {branchCounts.map(([branch, count]) => (
                <div className="hr-horizontal-bar" key={branch}>
                  <span>{branch}</span><div><i style={{ width: `${(count / Math.max(...branchCounts.map(([, total]) => total))) * 100}%` }} /></div><strong>{count}</strong>
                </div>
              ))}
            </div>
          ) : <p>No employee records found.</p>}
        </article>

        <article className="hr-card hr-dashboard-chart">
          <header><h2><UserRoundPlus size={15} /> Recent joiners</h2><span className="hr-chart-caption">Latest 6</span></header>
          {loading ? <p>Loading employee records…</p> : recentJoiners.length ? (
            <ul className="hr-dashboard-list">
              {recentJoiners.map(employee => (
                <li key={employee.id}>
                  <span className="hr-list-icon"><UserRoundPlus size={14} /></span>
                  <div>
                    <strong>{employee.firstName} {employee.lastName}</strong>
                    <span>{employee.designation || '—'} · {employee.branchName || 'Unassigned'} · {formatDate(employee.joiningDate)}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p>No join dates have been recorded.</p>}
        </article>
      </section>
    </main>
  )
}
