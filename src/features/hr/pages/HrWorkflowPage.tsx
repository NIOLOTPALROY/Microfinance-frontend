import { useMemo, useState, type ReactNode } from 'react'
import {
  ArrowDownToLine,
  BadgeCheck,
  CalendarDays,
  Check,
  Clock3,
  FileCheck2,
  FileText,
  LockKeyhole,
  Printer,
  Search,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import useAuth from '../../auth/hooks/useAuth'
import {
  demoJoiningLetters,
  demoOfferLetters,
  type DemoJoiningLetter,
  type DemoOfferLetter,
  type HrWorkflowPageName,
} from '../data/demoHrWorkflows'
import type { EmployeeLeaveRecord, EmployeeRecord, EmployeeSalarySlip } from '../types'
import '../styles/hr-workflows.css'

const salaryViewPermission = 'hr.salary.view'

type Props = {
  activePage: HrWorkflowPageName
  employees: EmployeeRecord[]
  onUpdateEmployees: (employees: EmployeeRecord[]) => void
  onViewProfile: (employee: EmployeeRecord) => void
}

type LetterPreview = {
  id: string
  employeeName: string
  employeeId: string
  designation: string
  branchName: string
  letterType: 'Offer Letter' | 'Joining Letter'
  letterDate: string
  joiningDate: string
}

type SlipPreview = {
  employee: EmployeeRecord
  slip: EmployeeSalarySlip
}

function fullName(employee: EmployeeRecord) {
  return `${employee.firstName} ${employee.lastName}`
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value)
}

function formatDate(value: string) {
  if (!value || value === '—') return value || '—'
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function statusClass(value: string) {
  return value.toLowerCase().replaceAll(' ', '-')
}

function nameMatches(query: string, ...values: string[]) {
  return values.join(' ').toLowerCase().includes(query.trim().toLowerCase())
}

function StatusBadge({ children }: { children: string }) {
  return <span className={`hr-status hr-status--${statusClass(children)}`}>{children}</span>
}

function PageHeader({ title, description }: { title: string; description: string }) {
  return (
    <>
      <header className="hr-page-header">
        <div><p>PEOPLE OPERATIONS</p><h1>{title}</h1><span>{description}</span></div>
        <span className="hr-page-header__tag"><span className="hr-demo-dot" /> DEMO DATA</span>
      </header>
      <div className="hr-data-notice" role="note">Fictional frontend sample data. Review actions update this browser session only; no HR API or database is connected.</div>
    </>
  )
}

function SummaryCards({ items }: { items: Array<{ label: string; value: string | number; hint: string; icon: ReactNode }> }) {
  return <section className="hr-workflow-stats">{items.map(item => (
    <article className="hr-workflow-stat" key={item.label}>
      <span className="hr-workflow-stat__icon">{item.icon}</span>
      <div><span>{item.label}</span><strong>{item.value}</strong><small>{item.hint}</small></div>
    </article>
  ))}</section>
}

function AccessRestricted() {
  return (
    <section className="hr-workflow-restricted" role="status">
      <LockKeyhole size={25} />
      <h2>Salary access restricted</h2>
      <p>Your account needs the <code>{salaryViewPermission}</code> permission to view salary information or salary slips.</p>
    </section>
  )
}

function LetterPreviewDialog({ letter, onClose }: { letter: LetterPreview; onClose: () => void }) {
  return (
    <div className="hr-letter-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <article className="hr-letter-preview" role="dialog" aria-modal="true" aria-labelledby="hr-letter-title">
        <header>
          <div className="hr-letter-brand"><span>D</span><div><strong>DoorToDoor Microfinance</strong><small>PEOPLE OPERATIONS · DEMO DOCUMENT</small></div></div>
          <button type="button" className="hr-icon-button" onClick={onClose} aria-label="Close preview"><X size={18} /></button>
        </header>
        <div className="hr-letter-paper">
          <p>{formatDate(letter.letterDate)}</p>
          <h2 id="hr-letter-title">{letter.letterType}</h2>
          <p>To,<br /><strong>{letter.employeeName}</strong><br />{letter.employeeId}</p>
          <p>Dear {letter.employeeName.split(' ')[0]},</p>
          <p>This is a sample {letter.letterType.toLowerCase()} for the position of <strong>{letter.designation}</strong> at our <strong>{letter.branchName}</strong>. The joining date recorded in this demo is <strong>{formatDate(letter.joiningDate)}</strong>.</p>
          <p>This preview uses fictional demo data and is not an official employment document.</p>
          <p className="hr-letter-signoff">Regards,<br /><strong>Human Resources</strong><br />DoorToDoor Microfinance</p>
        </div>
        <footer><span>DEMO PREVIEW · Not an official letter</span><button type="button" className="hr-secondary-button" onClick={() => window.print()}><Printer size={14} /> Print</button></footer>
      </article>
    </div>
  )
}

function SalarySlipDialog({ preview, onClose }: { preview: SlipPreview; onClose: () => void }) {
  const { employee, slip } = preview
  return (
    <div className="hr-slip-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <article className="hr-slip-preview" role="dialog" aria-modal="true" aria-labelledby="hr-slip-title">
        <header>
          <div className="hr-letter-brand"><span>D</span><div><strong>DoorToDoor Microfinance</strong><small>SALARY STATEMENT · DEMO DATA</small></div></div>
          <button type="button" className="hr-icon-button" onClick={onClose} aria-label="Close salary slip"><X size={18} /></button>
        </header>
        <section>
          <h2 id="hr-slip-title">Salary slip · {slip.month}</h2>
          <dl>
            <div><dt>Employee</dt><dd>{fullName(employee)}</dd></div>
            <div><dt>Employee ID</dt><dd>{employee.employeeId}</dd></div>
            <div><dt>Branch</dt><dd>{employee.branchName}</dd></div>
            <div><dt>Paid days</dt><dd>{slip.paidDays}</dd></div>
            <div><dt>Payment date</dt><dd>{formatDate(slip.paymentDate)}</dd></div>
            <div><dt>Payment status</dt><dd>{slip.paymentStatus}</dd></div>
            <div><dt>Gross salary</dt><dd>{formatCurrency(slip.grossSalary)}</dd></div>
            <div><dt>Net salary</dt><dd>{formatCurrency(slip.netSalary)}</dd></div>
          </dl>
          <p>Fictional salary statement for frontend demonstration only. This is not a payroll document.</p>
        </section>
        <footer><span>DEMO DATA · Not an official salary statement</span><button type="button" className="hr-secondary-button" onClick={() => window.print()}><Printer size={14} /> Print / Save PDF</button></footer>
      </article>
    </div>
  )
}

export default function HrWorkflowPage({ activePage, employees, onUpdateEmployees, onViewProfile }: Props) {
  const [query, setQuery] = useState('')
  const [selectedBranch, setSelectedBranch] = useState('')
  const [notice, setNotice] = useState('')
  const [previewLetter, setPreviewLetter] = useState<LetterPreview | null>(null)
  const [previewSlip, setPreviewSlip] = useState<SlipPreview | null>(null)
  const { hasPermission } = useAuth()
  const canViewSalary = hasPermission(salaryViewPermission)
  const activeEmployees = employees.filter(employee => employee.status.toLowerCase() === 'active')
  const branches = [...new Set(employees.map(employee => employee.branchName))]
  const reportAttendanceCounts = [
    ['Present', employees.reduce((sum, employee) => sum + (employee.attendance?.presentDays ?? 0), 0)],
    ['Absent', employees.reduce((sum, employee) => sum + (employee.attendance?.absentDays ?? 0), 0)],
    ['Half day', employees.reduce((sum, employee) => sum + (employee.attendance?.halfDays ?? 0), 0)],
    ['Approved leave', employees.reduce((sum, employee) => sum + (employee.attendance?.approvedLeaveDays ?? 0), 0)],
  ] as const
  const queryValue = query.trim().toLowerCase()

  const leaveRows = useMemo(() => employees.flatMap(employee =>
    (employee.leaveHistory ?? []).map((leave, index) => ({
      employee,
      leave,
      key: `${employee.id}-${leave.startDate}-${index}`,
    })),
  ).sort((a, b) => b.leave.startDate.localeCompare(a.leave.startDate)), [employees])

  const filteredLeaveRows = leaveRows.filter(({ employee, leave }) =>
    (!selectedBranch || employee.branchName === selectedBranch) &&
    (!queryValue || nameMatches(queryValue, fullName(employee), employee.employeeId, leave.type, leave.status)),
  )

  const filteredEmployees = employees.filter(employee =>
    (!selectedBranch || employee.branchName === selectedBranch) &&
    (!queryValue || nameMatches(queryValue, fullName(employee), employee.employeeId, employee.designation, employee.department)),
  )

  const offers = demoOfferLetters.filter(letter =>
    (!selectedBranch || letter.branchName === selectedBranch) &&
    (!queryValue || nameMatches(queryValue, letter.id, letter.employeeName, letter.employeeId, letter.designation, letter.status)),
  )
  const joiningLetters = demoJoiningLetters.filter(letter =>
    (!selectedBranch || letter.branchName === selectedBranch) &&
    (!queryValue || nameMatches(queryValue, letter.id, letter.employeeName, letter.employeeId, letter.designation, letter.status)),
  )
  const salarySlips = employees.flatMap(employee => (employee.salarySlips ?? []).map(slip => ({
    employee,
    slip,
  }))).filter(({ employee, slip }) =>
    (!selectedBranch || employee.branchName === selectedBranch) &&
    (!queryValue || nameMatches(queryValue, fullName(employee), employee.employeeId, slip.month, slip.paymentStatus)),
  ).sort((a, b) => new Date(`${b.slip.month} 1`).getTime() - new Date(`${a.slip.month} 1`).getTime())

  function createLetterPreview(letter: DemoOfferLetter | DemoJoiningLetter, letterType: LetterPreview['letterType']) {
    setPreviewLetter({
      id: letter.id,
      employeeName: letter.employeeName,
      employeeId: letter.employeeId,
      designation: letter.designation,
      branchName: letter.branchName,
      letterType,
      letterDate: letter.issueDate,
      joiningDate: letter.joiningDate,
    })
  }

  function updateLeaveStatus(employeeId: string, leave: EmployeeLeaveRecord, status: 'Approved' | 'Rejected') {
    const updatedEmployees = employees.map(employee => employee.id !== employeeId ? employee : {
      ...employee,
      leaveHistory: employee.leaveHistory?.map(record =>
        record.startDate === leave.startDate && record.type === leave.type ? { ...record, status } : record,
      ),
    })
    onUpdateEmployees(updatedEmployees)
    setNotice(`${leave.type} request ${status.toLowerCase()} in this demo session only.`)
  }

  function downloadReport() {
    const report: Record<string, unknown> = {
      demoData: true,
      generatedAt: new Date().toISOString(),
      headcount: employees.length,
      activeHeadcount: activeEmployees.length,
      employeesByBranch: branches.map(branchName => ({
        branchName,
        count: employees.filter(employee => employee.branchName === branchName).length,
      })),
      attendance: {
        present: employees.reduce((total, employee) => total + (employee.attendance?.presentDays ?? 0), 0),
        absent: employees.reduce((total, employee) => total + (employee.attendance?.absentDays ?? 0), 0),
        halfDays: employees.reduce((total, employee) => total + (employee.attendance?.halfDays ?? 0), 0),
      },
    }
    if (canViewSalary) {
      report.salary = {
        monthlyGross: employees.reduce((total, employee) => total + (employee.salaryInfo?.grossSalary ?? 0), 0),
        monthlyNet: employees.reduce((total, employee) => total + (employee.salaryInfo?.netSalary ?? 0), 0),
      }
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'hr-demo-report.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  const searchTools = (
    <div className="hr-workflow-tools">
      <label className="hr-search"><Search size={16} /><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search name, ID, or record" aria-label="Search HR records" /></label>
      <label className="hr-workflow-branch"><span className="hr-sr-only">Branch</span><select value={selectedBranch} onChange={event => setSelectedBranch(event.target.value)}><option value="">All branches</option>{branches.map(branch => <option key={branch}>{branch}</option>)}</select></label>
    </div>
  )

  const titleDescription: Record<HrWorkflowPageName, string> = {
    'Offer Letters': 'Review and preview sample employee offers and candidate offers.',
    'Joining Letters': 'Track sample joining letters issued to new employees.',
    Attendance: 'Review monthly attendance summaries for the demo team.',
    'Leave Management': 'Review and process sample employee leave requests.',
    'Salary Management': 'Review demo compensation records and effective dates.',
    'Salary Slips': 'Review sample salary statements and payment status.',
    'HR Reports': 'Explore headcount, attendance, and permitted payroll summaries.',
  }

  return (
    <main className="hr-page hr-workflow-page">
      <PageHeader title={activePage} description={titleDescription[activePage]} />
      {notice && <div className="hr-data-notice hr-workflow-feedback" role="status">{notice}</div>}

      {activePage === 'Offer Letters' && <>
        <SummaryCards items={[
          { label: 'Total offers', value: demoOfferLetters.length, hint: 'All demo records', icon: <FileText size={17} /> },
          { label: 'Awaiting response', value: demoOfferLetters.filter(letter => letter.status === 'Awaiting Response').length, hint: 'Candidate follow-up', icon: <Clock3 size={17} /> },
          { label: 'Accepted offers', value: demoOfferLetters.filter(letter => letter.status === 'Accepted').length, hint: 'Offer accepted', icon: <BadgeCheck size={17} /> },
        ]} />
        <section className="hr-card hr-workflow-card">
          <header className="hr-workflow-card-header"><div><h2>Offer letter register</h2><span>{offers.length} matching records</span></div>{searchTools}</header>
          <div className="hr-table-scroll"><table className="hr-employee-table hr-workflow-table">
            <thead><tr><th>Offer ID</th><th>Candidate / employee</th><th>Position</th><th>Branch</th><th>Issue date</th><th>Joining date</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>{offers.map(letter => <tr key={letter.id}>
              <td>{letter.id}</td><td><strong>{letter.employeeName}</strong><small className="hr-table-subline">{letter.employeeId}</small></td>
              <td>{letter.designation}</td><td>{letter.branchName}</td><td>{formatDate(letter.issueDate)}</td><td>{formatDate(letter.joiningDate)}</td>
              <td><StatusBadge>{letter.status}</StatusBadge></td>
              <td><button className="hr-row-action" type="button" onClick={() => createLetterPreview(letter, 'Offer Letter')}><FileText size={14} /> Preview</button></td>
            </tr>)}</tbody>
          </table>{!offers.length && <div className="hr-empty-state"><FileText size={24} /><strong>No matching offer letters</strong><span>Try another name, ID, or branch.</span></div>}</div>
        </section>
      </>}

      {activePage === 'Joining Letters' && <>
        <SummaryCards items={[
          { label: 'Joining letters', value: demoJoiningLetters.length, hint: 'All demo records', icon: <FileCheck2 size={17} /> },
          { label: 'Acknowledged', value: demoJoiningLetters.filter(letter => letter.status === 'Acknowledged').length, hint: 'Received by employee', icon: <Check size={17} /> },
          { label: 'Awaiting acknowledgement', value: demoJoiningLetters.filter(letter => letter.status === 'Issued').length, hint: 'Follow-up required', icon: <Clock3 size={17} /> },
        ]} />
        <section className="hr-card hr-workflow-card">
          <header className="hr-workflow-card-header"><div><h2>Joining letter register</h2><span>{joiningLetters.length} matching records</span></div>{searchTools}</header>
          <div className="hr-table-scroll"><table className="hr-employee-table hr-workflow-table">
            <thead><tr><th>Letter ID</th><th>Employee</th><th>Designation</th><th>Branch</th><th>Issue date</th><th>Joining date</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>{joiningLetters.map(letter => <tr key={letter.id}>
              <td>{letter.id}</td><td><strong>{letter.employeeName}</strong><small className="hr-table-subline">{letter.employeeId}</small></td>
              <td>{letter.designation}</td><td>{letter.branchName}</td><td>{formatDate(letter.issueDate)}</td><td>{formatDate(letter.joiningDate)}</td>
              <td><StatusBadge>{letter.status}</StatusBadge></td>
              <td><button className="hr-row-action" type="button" onClick={() => createLetterPreview(letter, 'Joining Letter')}><FileText size={14} /> Preview</button></td>
            </tr>)}</tbody>
          </table>{!joiningLetters.length && <div className="hr-empty-state"><FileText size={24} /><strong>No matching joining letters</strong><span>Try another name, ID, or branch.</span></div>}</div>
        </section>
      </>}

      {activePage === 'Attendance' && <>
        <SummaryCards items={[
          { label: 'Active employees', value: activeEmployees.length, hint: 'Current demo team', icon: <Users size={17} /> },
          { label: 'Present days', value: employees.reduce((total, employee) => total + (employee.attendance?.presentDays ?? 0), 0), hint: 'This demo month', icon: <Check size={17} /> },
          { label: 'Absent days', value: employees.reduce((total, employee) => total + (employee.attendance?.absentDays ?? 0), 0), hint: 'This demo month', icon: <CalendarDays size={17} /> },
          { label: 'Half days', value: employees.reduce((total, employee) => total + (employee.attendance?.halfDays ?? 0), 0), hint: 'This demo month', icon: <Clock3 size={17} /> },
        ]} />
        <section className="hr-card hr-workflow-card">
          <header className="hr-workflow-card-header"><div><h2>Monthly attendance summary</h2><span>Attendance period: December 2026 · DEMO DATA</span></div>{searchTools}</header>
          <div className="hr-table-scroll"><table className="hr-employee-table hr-workflow-table">
            <thead><tr><th>Employee</th><th>Branch</th><th>Present</th><th>Absent</th><th>Half day</th><th>Approved leave</th><th>Attendance rate</th><th>Action</th></tr></thead>
            <tbody>{filteredEmployees.map(employee => {
              const record = employee.attendance
              const scheduledDays = (record?.presentDays ?? 0) + (record?.absentDays ?? 0) + (record?.halfDays ?? 0)
              const rate = scheduledDays ? Math.round(((record?.presentDays ?? 0) / scheduledDays) * 100) : 0
              return <tr key={employee.id}>
                <td><strong>{fullName(employee)}</strong><small className="hr-table-subline">{employee.employeeId}</small></td>
                <td>{employee.branchName}</td><td>{record?.presentDays ?? 0}</td><td>{record?.absentDays ?? 0}</td><td>{record?.halfDays ?? 0}</td><td>{record?.approvedLeaveDays ?? 0}</td>
                <td><span className="hr-attendance-meter"><i><b style={{ width: `${rate}%` }} /></i>{rate}%</span></td>
                <td><button className="hr-row-action" type="button" onClick={() => onViewProfile(employee)}><Users size={14} /> Profile</button></td>
              </tr>
            })}</tbody>
          </table>{!filteredEmployees.length && <div className="hr-empty-state"><Users size={24} /><strong>No matching employees</strong><span>Try another name or branch.</span></div>}</div>
        </section>
      </>}

      {activePage === 'Leave Management' && <>
        <SummaryCards items={[
          { label: 'Leave requests', value: leaveRows.length, hint: 'All recorded requests', icon: <CalendarDays size={17} /> },
          { label: 'Pending review', value: leaveRows.filter(row => row.leave.status === 'Pending').length, hint: 'Action required', icon: <Clock3 size={17} /> },
          { label: 'Approved', value: leaveRows.filter(row => row.leave.status === 'Approved').length, hint: 'Approved demo records', icon: <Check size={17} /> },
          { label: 'Rejected', value: leaveRows.filter(row => row.leave.status === 'Rejected').length, hint: 'Rejected demo records', icon: <X size={17} /> },
        ]} />
        <section className="hr-card hr-workflow-card">
          <header className="hr-workflow-card-header"><div><h2>Leave register</h2><span>{filteredLeaveRows.length} matching requests</span></div>{searchTools}</header>
          <div className="hr-table-scroll"><table className="hr-employee-table hr-workflow-table">
            <thead><tr><th>Employee</th><th>Branch</th><th>Leave type</th><th>Start date</th><th>End date</th><th>Days</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>{filteredLeaveRows.map(({ employee, leave, key }) => <tr key={key}>
              <td><strong>{fullName(employee)}</strong><small className="hr-table-subline">{employee.employeeId}</small></td><td>{employee.branchName}</td>
              <td>{leave.type}</td><td>{formatDate(leave.startDate)}</td><td>{formatDate(leave.endDate)}</td><td>{leave.days}</td><td><StatusBadge>{leave.status}</StatusBadge></td>
              <td className="hr-workflow-actions">
                {leave.status === 'Pending' ? <>
                  <button className="hr-row-action hr-row-action--approve" type="button" onClick={() => updateLeaveStatus(employee.id, leave, 'Approved')}><Check size={14} /> Approve</button>
                  <button className="hr-row-action hr-row-action--reject" type="button" onClick={() => updateLeaveStatus(employee.id, leave, 'Rejected')}><X size={14} /> Reject</button>
                </> : <button className="hr-row-action" type="button" onClick={() => onViewProfile(employee)}><Users size={14} /> Profile</button>}
              </td>
            </tr>)}</tbody>
          </table>{!filteredLeaveRows.length && <div className="hr-empty-state"><CalendarDays size={24} /><strong>No matching leave requests</strong><span>Try another name, ID, or branch.</span></div>}</div>
        </section>
      </>}

      {activePage === 'Salary Management' && <>
        {!canViewSalary ? <AccessRestricted /> : <>
          <SummaryCards items={[
            { label: 'Employees on payroll', value: employees.filter(employee => employee.salaryInfo).length, hint: 'Demo salary records', icon: <Users size={17} /> },
            { label: 'Monthly gross', value: formatCurrency(employees.reduce((total, employee) => total + (employee.salaryInfo?.grossSalary ?? 0), 0)), hint: 'Current salary data', icon: <Wallet size={17} /> },
            { label: 'Monthly net', value: formatCurrency(employees.reduce((total, employee) => total + (employee.salaryInfo?.netSalary ?? 0), 0)), hint: 'After listed deductions', icon: <BadgeCheck size={17} /> },
          ]} />
          <section className="hr-card hr-workflow-card">
            <header className="hr-workflow-card-header"><div><h2>Compensation register</h2><span>Effective salary details · DEMO DATA</span></div>{searchTools}</header>
            <div className="hr-table-scroll"><table className="hr-employee-table hr-workflow-table">
              <thead><tr><th>Employee</th><th>Branch</th><th>Salary method</th><th>Basic</th><th>Allowances</th><th>Deductions</th><th>Gross</th><th>Net</th><th>Effective</th></tr></thead>
              <tbody>{filteredEmployees.filter(employee => employee.salaryInfo).map(employee => {
                const salary = employee.salaryInfo!
                const allowances = salary.allowances.reduce((total, item) => total + item.amount, 0)
                const deductions = salary.deductions.reduce((total, item) => total + item.amount, 0)
                return <tr key={employee.id}>
                  <td><strong>{fullName(employee)}</strong><small className="hr-table-subline">{employee.employeeId}</small></td><td>{employee.branchName}</td><td>{salary.method}</td>
                  <td>{formatCurrency(salary.basicSalary)}</td><td>{formatCurrency(allowances)}</td><td>{formatCurrency(deductions)}</td><td><strong>{formatCurrency(salary.grossSalary)}</strong></td><td><strong>{formatCurrency(salary.netSalary)}</strong></td><td>{formatDate(salary.effectiveDate)}</td>
                </tr>
              })}</tbody>
            </table></div>
          </section>
        </>}
      </>}

      {activePage === 'Salary Slips' && <>
        {!canViewSalary ? <AccessRestricted /> : <>
          <SummaryCards items={[
            { label: 'Salary statements', value: salarySlips.length, hint: 'Available demo slips', icon: <FileText size={17} /> },
            { label: 'Paid', value: salarySlips.filter(({ slip }) => slip.paymentStatus === 'Paid').length, hint: 'Payment complete', icon: <Check size={17} /> },
            { label: 'Gross total', value: formatCurrency(salarySlips.reduce((total, { slip }) => total + slip.grossSalary, 0)), hint: 'Across listed slips', icon: <Wallet size={17} /> },
          ]} />
          <section className="hr-card hr-workflow-card">
            <header className="hr-workflow-card-header"><div><h2>Salary slip register</h2><span>Download opens the print dialog, where “Save as PDF” may be selected.</span></div>{searchTools}</header>
            <div className="hr-table-scroll"><table className="hr-employee-table hr-workflow-table">
              <thead><tr><th>Employee</th><th>Branch</th><th>Salary month</th><th>Gross salary</th><th>Net salary</th><th>Paid days</th><th>Payment status</th><th>Payment date</th><th>Action</th></tr></thead>
              <tbody>{salarySlips.map(({ employee, slip }) => <tr key={slip.id}>
                <td><strong>{fullName(employee)}</strong><small className="hr-table-subline">{employee.employeeId}</small></td><td>{employee.branchName}</td><td>{slip.month}</td>
                <td>{formatCurrency(slip.grossSalary)}</td><td>{formatCurrency(slip.netSalary)}</td><td>{slip.paidDays}</td><td><StatusBadge>{slip.paymentStatus}</StatusBadge></td><td>{formatDate(slip.paymentDate)}</td>
                <td><button className="hr-row-action" type="button" onClick={() => setPreviewSlip({ employee, slip })}><FileText size={14} /> Preview</button></td>
              </tr>)}</tbody>
            </table>{!salarySlips.length && <div className="hr-empty-state"><FileText size={24} /><strong>No salary slips found</strong><span>There are no matching slip records in this demo data.</span></div>}</div>
          </section>
        </>}
      </>}

      {activePage === 'HR Reports' && <>
        <div className="hr-report-toolbar"><span>Aggregated from the shared employee demo records.</span><button className="hr-secondary-button" type="button" onClick={downloadReport}><ArrowDownToLine size={15} /> Download summary</button></div>
        <SummaryCards items={[
          { label: 'Total employees', value: employees.length, hint: 'All branches', icon: <Users size={17} /> },
          { label: 'Active employees', value: activeEmployees.length, hint: 'Current demo team', icon: <BadgeCheck size={17} /> },
          { label: 'Open leave requests', value: leaveRows.filter(row => row.leave.status === 'Pending').length, hint: 'Awaiting review', icon: <CalendarDays size={17} /> },
          { label: 'Departments', value: new Set(employees.map(employee => employee.department)).size, hint: 'Represented in sample', icon: <FileCheck2 size={17} /> },
        ]} />
        <section className="hr-report-grid">
          <article className="hr-card hr-report-card"><header><h2>Employees by branch</h2><span>Headcount</span></header>
            <div className="hr-report-bars">{branches.map(branch => {
              const count = employees.filter(employee => employee.branchName === branch).length
              const max = Math.max(1, ...branches.map(name => employees.filter(employee => employee.branchName === name).length))
              return <div key={branch}><span>{branch}</span><i><b style={{ width: `${(count / max) * 100}%` }} /></i><strong>{count}</strong></div>
            })}</div>
          </article>
          <article className="hr-card hr-report-card"><header><h2>Attendance snapshot</h2><span>Demo month</span></header>
            <div className="hr-report-bars">{reportAttendanceCounts.map(([label, count]) => {
              const max = Math.max(1, ...reportAttendanceCounts.map(([, value]) => value))
              return <div key={label}><span>{label}</span><i><b style={{ width: `${(count / max) * 100}%` }} /></i><strong>{count}</strong></div>
            })}</div>
          </article>
          <article className="hr-card hr-report-card"><header><h2>Department distribution</h2><span>Headcount</span></header>
            <div className="hr-report-bars">{[...new Set(employees.map(employee => employee.department))].map(department => {
              const count = employees.filter(employee => employee.department === department).length
              const max = Math.max(1, ...employees.map(employee => employees.filter(record => record.department === employee.department).length))
              return <div key={department}><span>{department}</span><i><b style={{ width: `${(count / max) * 100}%` }} /></i><strong>{count}</strong></div>
            })}</div>
          </article>
          <article className="hr-card hr-report-card hr-report-card--salary">
            <header><h2>Payroll summary</h2><span>{canViewSalary ? 'DEMO DATA' : 'Restricted'}</span></header>
            {canViewSalary ? <div className="hr-report-payroll"><div><span>Monthly gross</span><strong>{formatCurrency(employees.reduce((sum, employee) => sum + (employee.salaryInfo?.grossSalary ?? 0), 0))}</strong></div><div><span>Monthly net</span><strong>{formatCurrency(employees.reduce((sum, employee) => sum + (employee.salaryInfo?.netSalary ?? 0), 0))}</strong></div><small>Visible only with the {salaryViewPermission} permission.</small></div> : <div className="hr-report-restricted"><LockKeyhole size={17} /> Payroll totals require the {salaryViewPermission} permission.</div>}
          </article>
        </section>
      </>}
      {previewLetter && <LetterPreviewDialog letter={previewLetter} onClose={() => setPreviewLetter(null)} />}
      {previewSlip && <SalarySlipDialog preview={previewSlip} onClose={() => setPreviewSlip(null)} />}
    </main>
  )
}
