import { useMemo } from 'react'
import {
  Activity,
  Cake,
  CalendarCheck,
  CircleAlert,
  Clock3,
  UserRoundPlus,
  Users,
  Wallet,
} from 'lucide-react'
import useAuth from '../../auth/hooks/useAuth'
import type { EmployeeRecord } from '../types'

const salaryViewPermission = 'hr.salary.view'

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value)
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value))
}

function getUpcomingBirthdays(employees: EmployeeRecord[]) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return employees
    .map(employee => {
      const [, month, day] = employee.dateOfBirth.split('-').map(Number)
      const birthday = new Date(today.getFullYear(), month - 1, day)
      if (birthday < today) birthday.setFullYear(today.getFullYear() + 1)
      const daysUntil = Math.ceil((birthday.getTime() - today.getTime()) / 86400000)
      return { employee, birthday, daysUntil }
    })
    .filter(item => item.daysUntil <= 45)
    .sort((a, b) => a.daysUntil - b.daysUntil)
}

export default function HRDashboardPage({ employees }: { employees: EmployeeRecord[] }) {
  const { hasPermission } = useAuth()
  const canViewSalary = hasPermission(salaryViewPermission)
  const activeEmployees = employees.filter(employee => employee.status.toLowerCase() === 'active')
  const totalPresent = employees.reduce((sum, employee) => sum + (employee.attendance?.presentDays ?? 0), 0)
  const totalAbsent = employees.reduce((sum, employee) => sum + (employee.attendance?.absentDays ?? 0), 0)
  const totalHalfDays = employees.reduce((sum, employee) => sum + (employee.attendance?.halfDays ?? 0), 0)
  const attendanceDenominator = totalPresent + totalAbsent + totalHalfDays
  const attendanceRate = attendanceDenominator ? Math.round((totalPresent / attendanceDenominator) * 100) : 0

  const branchCounts = useMemo(() => {
    const counts = new Map<string, number>()
    employees.forEach(employee => counts.set(employee.branchName, (counts.get(employee.branchName) ?? 0) + 1))
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [employees])

  const joiningCounts = useMemo(() => {
    const counts = new Map<string, number>()
    employees.forEach(employee => {
      const year = employee.joiningDate.slice(0, 4)
      counts.set(year, (counts.get(year) ?? 0) + 1)
    })
    return [...counts.entries()].sort(([yearA], [yearB]) => yearA.localeCompare(yearB))
  }, [employees])

  const salarySeries = useMemo(() => {
    const totals = new Map<string, number>()
    employees.forEach(employee => employee.salarySlips?.forEach(slip => {
      const key = `${slip.month.split(' ')[0]} ${slip.month.split(' ')[1]}`
      totals.set(key, (totals.get(key) ?? 0) + slip.grossSalary)
    }))
    return [...totals.entries()].sort(([a], [b]) => new Date(`${a} 1`).getTime() - new Date(`${b} 1`).getTime())
  }, [employees])

  const pendingItems = employees.flatMap(employee => [
    ...(employee.leaveHistory ?? [])
      .filter(leave => leave.status.toLowerCase() === 'pending')
      .map(leave => ({
        id: `leave-${employee.id}-${leave.startDate}`,
        title: `${leave.type} request`,
        employee: `${employee.firstName} ${employee.lastName}`,
        detail: `${leave.days} day${leave.days === 1 ? '' : 's'} · ${formatDate(leave.startDate)}`,
      })),
    ...(employee.documents ?? [])
      .filter(document => document.verificationStatus.toLowerCase() === 'pending')
      .map(document => ({
        id: `document-${document.id}`,
        title: `${document.type} verification`,
        employee: `${employee.firstName} ${employee.lastName}`,
        detail: document.name,
      })),
  ])

  const activityItems = employees.flatMap(employee =>
    (employee.activityHistory ?? []).map(activity => ({
      ...activity,
      employeeName: `${employee.firstName} ${employee.lastName}`,
    })),
  ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5)

  const upcomingBirthdays = getUpcomingBirthdays(employees)
  const totalGrossSalary = employees.reduce((sum, employee) => sum + (employee.salaryInfo?.grossSalary ?? 0), 0)
  const maxBranchCount = Math.max(1, ...branchCounts.map(([, count]) => count))
  const maxJoiningCount = Math.max(1, ...joiningCounts.map(([, count]) => count))
  const maxSalary = Math.max(1, ...salarySeries.map(([, amount]) => amount))

  const metrics = [
    { label: 'Total employees', value: employees.length.toString(), icon: <Users size={17} />, note: 'Across all demo branches' },
    { label: 'Active employees', value: activeEmployees.length.toString(), icon: <CalendarCheck size={17} />, note: 'Currently active' },
    { label: 'Attendance rate', value: `${attendanceRate}%`, icon: <Activity size={17} />, note: 'Current demo month' },
    { label: 'Pending HR items', value: pendingItems.length.toString(), icon: <CircleAlert size={17} />, note: 'Leave and document review' },
    { label: 'New joiners', value: employees.filter(employee => employee.joiningDate.startsWith(new Date().getFullYear().toString())).length.toString(), icon: <UserRoundPlus size={17} />, note: 'Joined this calendar year' },
  ]

  if (canViewSalary) {
    metrics.push({ label: 'Monthly salary total', value: formatCurrency(totalGrossSalary), icon: <Wallet size={17} />, note: 'Current demo salary records' })
  }

  return (
    <main className="hr-page">
      <header className="hr-page-header">
        <div>
          <p>PEOPLE OPERATIONS</p>
          <h1>HR Dashboard</h1>
          <span>Employee, attendance, and people operations overview.</span>
        </div>
        <span className="hr-page-header__tag"><span className="hr-demo-dot" /> DEMO DATA</span>
      </header>

      <div className="hr-data-notice" role="note">
        Fictional frontend sample data for review only. Changes are session-only; no employee API or database is connected.
      </div>

      <section className="hr-metrics" aria-label="HR summary">
        {metrics.map(metric => (
          <article className="hr-metric" key={metric.label}>
            <span className="hr-metric__icon">{metric.icon}</span>
            <div><span>{metric.label}</span><strong>{metric.value}</strong></div>
            <small>{metric.note}</small>
          </article>
        ))}
      </section>

      <section className="hr-charts">
        <article className="hr-card hr-dashboard-chart">
          <header><h2><Users size={15} /> Employees by branch</h2><span className="hr-chart-caption">Headcount</span></header>
          <div className="hr-horizontal-bars">
            {branchCounts.map(([branch, count]) => (
              <div className="hr-horizontal-bar" key={branch}>
                <span>{branch}</span><div><i style={{ width: `${(count / maxBranchCount) * 100}%` }} /></div><strong>{count}</strong>
              </div>
            ))}
          </div>
        </article>
        <article className="hr-card hr-dashboard-chart">
          <header><h2><UserRoundPlus size={15} /> Employee joinings</h2><span className="hr-chart-caption">By year</span></header>
          <div className="hr-column-bars">
            {joiningCounts.map(([year, count]) => (
              <div className="hr-column-bar" key={year}>
                <strong>{count}</strong><i style={{ height: `${Math.max(14, (count / maxJoiningCount) * 100)}%` }} /><span>{year}</span>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className={`hr-charts${canViewSalary ? '' : ' hr-charts--single'}`}>
        <article className="hr-card hr-dashboard-chart">
          <header><h2><CalendarCheck size={15} /> Attendance snapshot</h2><span className="hr-chart-caption">Current demo month</span></header>
          <div className="hr-attendance-summary">
            <div className="hr-attendance-rate"><strong>{attendanceRate}%</strong><span>Present</span></div>
            <div className="hr-attendance-legend">
              <span><i className="hr-legend-dot hr-legend-dot--present" />Present <b>{totalPresent}</b></span>
              <span><i className="hr-legend-dot hr-legend-dot--absent" />Absent <b>{totalAbsent}</b></span>
              <span><i className="hr-legend-dot hr-legend-dot--half" />Half day <b>{totalHalfDays}</b></span>
            </div>
          </div>
        </article>
        {canViewSalary && (
          <article className="hr-card hr-dashboard-chart">
            <header><h2><Wallet size={15} /> Gross payroll trend</h2><span className="hr-chart-caption">From demo salary slips</span></header>
            <div className="hr-column-bars hr-column-bars--salary">
              {salarySeries.map(([month, amount]) => (
                <div className="hr-column-bar" key={month}>
                  <strong>{formatCurrency(amount)}</strong><i style={{ height: `${Math.max(14, (amount / maxSalary) * 100)}%` }} /><span>{month}</span>
                </div>
              ))}
            </div>
          </article>
        )}
      </section>

      <section className="hr-insights">
        <article className="hr-card hr-insight-card">
          <header><h2><Clock3 size={15} /> Pending HR items</h2><span className="hr-insight-count">{pendingItems.length}</span></header>
          {pendingItems.length ? (
            <ul className="hr-dashboard-list">{pendingItems.map(item => (
              <li key={item.id}><span className="hr-list-icon"><CircleAlert size={14} /></span><div><strong>{item.title}</strong><span>{item.employee} · {item.detail}</span></div></li>
            ))}</ul>
          ) : <p>No pending items in the demo data.</p>}
        </article>
        <article className="hr-card hr-insight-card">
          <header><h2><Activity size={15} /> Recent activity</h2><span className="hr-chart-caption">Latest 5</span></header>
          {activityItems.length ? (
            <ul className="hr-dashboard-list">{activityItems.map(item => (
              <li key={item.id}><span className="hr-list-icon"><Activity size={14} /></span><div><strong>{item.action} · {item.employeeName}</strong><span>{item.detail} · {formatDate(item.date)}</span></div></li>
            ))}</ul>
          ) : <p>No activity recorded in the demo data.</p>}
        </article>
        <article className="hr-card hr-insight-card">
          <header><h2><Cake size={15} /> Upcoming birthdays</h2><span className="hr-chart-caption">Next 45 days</span></header>
          {upcomingBirthdays.length ? (
            <ul className="hr-dashboard-list">{upcomingBirthdays.map(({ employee, birthday, daysUntil }) => (
              <li key={employee.id}><span className="hr-list-icon"><Cake size={14} /></span><div><strong>{employee.firstName} {employee.lastName}</strong><span>{birthday.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · {daysUntil === 0 ? 'Today' : `In ${daysUntil} days`}</span></div></li>
            ))}</ul>
          ) : <p>No upcoming birthdays in the next 45 days.</p>}
        </article>
      </section>
    </main>
  )
}
