import { useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  BriefcaseBusiness,
  CalendarDays,
  Download,
  FileCheck2,
  FileText,
  LockKeyhole,
  Printer,
  UserRound,
} from 'lucide-react'
import useAuth from '../../auth/hooks/useAuth'
import type {
  AttendanceDayStatus,
  EmployeeRecord,
  EmployeeSalarySlip,
} from '../types'
import '../styles/employee-profile.css'

const salaryViewPermission = 'hr.salary.view'

const tabs = [
  'Overview',
  'Personal Details',
  'Employment Details',
  'Attendance',
  'Leave History',
  'Salary Information',
  'Salary Slips',
  'Documents',
  'Activity History',
] as const

type Props = {
  employee: EmployeeRecord
  onBack: () => void
  onEdit: () => void
  notice?: string
}

function initials(employee: EmployeeRecord) {
  return `${employee.firstName.slice(0, 1)}${employee.lastName.slice(0, 1)}`.toUpperCase()
}

function formatDate(value: string) {
  if (!value || value === '—') return value || '—'
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)
}

function formatMonth(value: string) {
  const date = new Date(`${value}-01T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
}

function DetailCard({ title, children }: { title: string; children: ReactNode }) {
  return <section className="employee-profile-card"><header><h2>{title}</h2></header>{children}</section>
}

function DetailGrid({ values }: { values: Array<[string, string | number | undefined]> }) {
  return <dl className="employee-profile-grid">{values.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}</dl>
}

function AccessRestricted() {
  return (
    <div className="employee-profile-restricted" role="status">
      <LockKeyhole size={23} />
      <strong>Salary information is restricted</strong>
      <span>Your account needs the <code>{salaryViewPermission}</code> permission to view salary information and salary slips.</span>
    </div>
  )
}

function calendarCells(month: string) {
  const [year, monthNumber] = month.split('-').map(Number)
  if (!year || !monthNumber) return []
  const numberOfDays = new Date(year, monthNumber, 0).getDate()
  const mondayFirstOffset = (new Date(year, monthNumber - 1, 1).getDay() + 6) % 7
  return [
    ...Array.from({ length: mondayFirstOffset }, () => null),
    ...Array.from({ length: numberOfDays }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`),
  ]
}

function statusClass(status: AttendanceDayStatus | string) {
  return status.toLowerCase().replaceAll(' ', '-')
}

function downloadDetails(employee: EmployeeRecord, includeSalary: boolean) {
  const details: Record<string, unknown> = {
    demoData: true,
    employeeId: employee.employeeId,
    name: `${employee.firstName} ${employee.lastName}`,
    dateOfBirth: employee.dateOfBirth,
    gender: employee.gender,
    mobileNumber: employee.mobileNumber,
    email: employee.email,
    emergencyContact: employee.emergencyContact,
    presentAddress: employee.presentAddress,
    permanentAddress: employee.permanentAddress,
    state: employee.state,
    district: employee.district,
    pinCode: employee.pinCode,
    joiningDate: employee.joiningDate,
    department: employee.department,
    designation: employee.designation,
    branch: employee.branchName,
    reportingManager: employee.reportingManager,
    employmentType: employee.employmentType,
    probationPeriod: employee.probationPeriod,
    employmentStatus: employee.status,
  }
  if (includeSalary && employee.salaryInfo) details.salaryInformation = employee.salaryInfo

  const blob = new Blob([JSON.stringify(details, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${employee.employeeId}-demo-details.json`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

function AttendancePanel({ employee }: { employee: EmployeeRecord }) {
  const attendance = employee.attendance
  if (!attendance) return <p className="employee-profile-empty">No attendance summary is included in this demo profile.</p>
  const statusByDate = new Map(attendance.calendar.map(day => [day.date, day.status]))
  const cells = calendarCells(attendance.month)

  return (
    <div className="employee-profile-stack">
      <div className="employee-profile-stats">
        <article><span>Present days</span><strong>{attendance.presentDays}</strong></article>
        <article><span>Absent days</span><strong>{attendance.absentDays}</strong></article>
        <article><span>Half days</span><strong>{attendance.halfDays}</strong></article>
        <article><span>Approved leave</span><strong>{attendance.approvedLeaveDays}</strong></article>
      </div>
      <DetailCard title={`Monthly attendance · ${formatMonth(attendance.month)}`}>
        <div className="employee-attendance-calendar">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => <span className="employee-calendar-weekday" key={day}>{day}</span>)}
          {cells.map((date, index) => {
            if (!date) return <span className="employee-calendar-cell employee-calendar-cell--blank" key={`blank-${index}`} />
            const dayStatus = statusByDate.get(date) ?? 'Not Marked'
            return <span
              className={`employee-calendar-cell employee-calendar-cell--${statusClass(dayStatus)}`}
              key={date}
              title={`${formatDate(date)} · ${dayStatus}`}
            >
              <b>{Number(date.slice(-2))}</b><small>{dayStatus === 'Not Marked' ? '—' : dayStatus}</small>
            </span>
          })}
        </div>
        <div className="employee-calendar-legend">
          {['Present', 'Absent', 'Half Day', 'Approved Leave', 'Not Marked'].map(status => <span key={status}><i className={`employee-calendar-dot employee-calendar-dot--${statusClass(status)}`} />{status}</span>)}
        </div>
      </DetailCard>
    </div>
  )
}

function SalarySlipPreview({ employee, slip, onClose }: { employee: EmployeeRecord; slip: EmployeeSalarySlip; onClose: () => void }) {
  return (
    <div className="employee-slip-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <article className="employee-slip-preview" role="dialog" aria-modal="true" aria-labelledby="employee-slip-title">
        <header className="employee-slip-brand">
          <div className="employee-slip-mark">D</div>
          <div><strong>DoorToDoor Microfinance</strong><span>Salary statement · DEMO DATA</span></div>
          <button type="button" onClick={onClose} aria-label="Close salary slip preview">×</button>
        </header>
        <h2 id="employee-slip-title">Salary Slip · {slip.month}</h2>
        <DetailGrid values={[
          ['Employee name', `${employee.firstName} ${employee.lastName}`],
          ['Employee ID', employee.employeeId],
          ['Designation', employee.designation],
          ['Department', employee.department],
          ['Branch', employee.branchName],
          ['Paid days', slip.paidDays],
          ['Gross salary', formatCurrency(slip.grossSalary)],
          ['Net salary', formatCurrency(slip.netSalary)],
          ['Payment status', slip.paymentStatus],
          ['Payment date', formatDate(slip.paymentDate)],
        ]} />
        <p className="employee-slip-demo-note">Illustrative frontend data only. This is not a payroll record or payment confirmation.</p>
        <footer><button className="hr-primary-button" type="button" onClick={() => window.print()}><Printer size={15} /> Print / Save as PDF</button></footer>
      </article>
    </div>
  )
}

export default function EmployeeProfilePage({ employee, onBack, onEdit, notice }: Props) {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]>('Overview')
  const [previewSlip, setPreviewSlip] = useState<EmployeeSalarySlip | null>(null)
  const [previewDocumentId, setPreviewDocumentId] = useState<string | null>(null)
  const { hasPermission } = useAuth()
  const canViewSalary = hasPermission(salaryViewPermission)
  const fullName = `${employee.firstName} ${employee.lastName}`
  const selectedDocument = employee.documents?.find(document => document.id === previewDocumentId)
  const attendanceSummary = employee.attendance
  const salary = employee.salaryInfo

  return (
    <main className="hr-page employee-profile-page">
      <div className="employee-profile-topline">
        <button type="button" className="hr-back-button" onClick={onBack}><ArrowLeft size={15} /> All Employees</button>
        <span className="hr-demo-badge">DEMO DATA</span>
      </div>
      <header className="employee-profile-header">
        <div className="employee-profile-identity">
          {employee.photoUrl
            ? <img className="employee-profile-photo" src={employee.photoUrl} alt={`${fullName} profile`} />
            : <span className="employee-profile-photo employee-profile-photo--initials" aria-label={`${fullName} initials`}>{initials(employee)}</span>}
          <div className="employee-profile-name">
            <span className="employee-profile-id">{employee.employeeId}</span>
            <h1>{fullName}</h1>
            <p>{employee.designation} <i /> {employee.department}</p>
            <div className="employee-profile-header-meta">
              <span><BriefcaseBusiness size={14} />{employee.branchName}</span>
              <span><CalendarDays size={14} />Joined {formatDate(employee.joiningDate)}</span>
              <span className={`hr-status hr-status--${employee.status.toLowerCase().replaceAll(' ', '-')}`}>{employee.status}</span>
            </div>
          </div>
        </div>
        <div className="employee-profile-actions">
          <button className="hr-secondary-button" type="button" onClick={() => downloadDetails(employee, canViewSalary)}><Download size={15} /> Download details</button>
          <button className="hr-secondary-button" type="button" onClick={() => window.print()}><Printer size={15} /> Print profile</button>
          <button className="hr-primary-button" type="button" onClick={onEdit}>Edit Profile</button>
        </div>
      </header>
      <div className="employee-profile-demo-notice" role="note">This employee and profile history are fictional frontend sample data. Editing updates this demo session only.</div>
      {notice && <div className="hr-data-notice" role="status">{notice}</div>}

      <nav className="employee-profile-tabs" role="tablist" aria-label="Employee profile sections">
        {tabs.map((tab, index) => <button
          type="button"
          role="tab"
          aria-selected={activeTab === tab}
          className={activeTab === tab ? 'is-active' : ''}
          key={tab}
          onClick={() => setActiveTab(tab)}
        >
          {index === 0 && <UserRound size={14} />}
          {index === 3 && <CalendarDays size={14} />}
          {index === 5 && <LockKeyhole size={14} />}
          {index === 7 && <FileCheck2 size={14} />}
          {tab}
        </button>)}
      </nav>

      <section className="employee-profile-tab-content" role="tabpanel">
        {activeTab === 'Overview' && (
          <div className="employee-profile-overview">
            <div className="employee-profile-main-column">
              <DetailCard title="Personal information"><DetailGrid values={[
                ['Full name', fullName],
                ['Date of birth', formatDate(employee.dateOfBirth)],
                ['Gender', employee.gender],
                ['Mobile', employee.mobileNumber],
                ['Email', employee.email],
                ['Emergency contact', employee.emergencyContact],
              ]} /></DetailCard>
              <DetailCard title="Employment information"><DetailGrid values={[
                ['Employee ID', employee.employeeId],
                ['Joining date', formatDate(employee.joiningDate)],
                ['Department', employee.department],
                ['Designation', employee.designation],
                ['Employment type', employee.employmentType],
                ['Probation period', employee.probationPeriod],
                ['Employment status', employee.status],
              ]} /></DetailCard>
              <DetailCard title="Address"><DetailGrid values={[
                ['Present address', employee.presentAddress],
                ['Permanent address', employee.permanentAddress],
                ['State', employee.state],
                ['District', employee.district],
                ['PIN code', employee.pinCode],
              ]} /></DetailCard>
            </div>
            <aside className="employee-profile-side-column">
              <DetailCard title="Employee summary"><DetailGrid values={[
                ['Branch', employee.branchName],
                ['Reporting manager', employee.reportingManager],
                ['Status', employee.status],
                ['Service since', formatDate(employee.joiningDate)],
              ]} /></DetailCard>
              <DetailCard title="Current month attendance">
                {attendanceSummary ? <div className="employee-profile-mini-stats">
                  <div><strong>{attendanceSummary.presentDays}</strong><span>Present</span></div>
                  <div><strong>{attendanceSummary.absentDays}</strong><span>Absent</span></div>
                  <div><strong>{attendanceSummary.halfDays}</strong><span>Half day</span></div>
                  <div><strong>{attendanceSummary.approvedLeaveDays}</strong><span>Paid leave</span></div>
                </div> : <p className="employee-profile-empty">No attendance data.</p>}
              </DetailCard>
            </aside>
          </div>
        )}

        {activeTab === 'Personal Details' && <DetailCard title="Personal and contact details"><DetailGrid values={[
          ['Full name', fullName],
          ['Date of birth', formatDate(employee.dateOfBirth)],
          ['Gender', employee.gender],
          ['Mobile', employee.mobileNumber],
          ['Email', employee.email],
          ['Emergency contact', employee.emergencyContact],
          ['Present address', employee.presentAddress],
          ['Permanent address', employee.permanentAddress],
          ['State', employee.state],
          ['District', employee.district],
          ['PIN code', employee.pinCode],
        ]} /></DetailCard>}

        {activeTab === 'Employment Details' && <DetailCard title="Employment information"><DetailGrid values={[
          ['Employee ID', employee.employeeId],
          ['Joining date', formatDate(employee.joiningDate)],
          ['Department', employee.department],
          ['Designation', employee.designation],
          ['Branch', employee.branchName],
          ['Reporting manager', employee.reportingManager],
          ['Employment type', employee.employmentType],
          ['Probation period', employee.probationPeriod],
          ['Employment status', employee.status],
        ]} /></DetailCard>}

        {activeTab === 'Attendance' && <AttendancePanel employee={employee} />}

        {activeTab === 'Leave History' && <DetailCard title="Leave history">
          {employee.leaveHistory?.length ? <div className="employee-profile-table-wrap"><table className="employee-profile-table">
            <thead><tr><th>Leave type</th><th>Start date</th><th>End date</th><th>Days</th><th>Status</th></tr></thead>
            <tbody>{employee.leaveHistory.map((leave, index) => <tr key={`${leave.startDate}-${index}`}><td>{leave.type}</td><td>{formatDate(leave.startDate)}</td><td>{formatDate(leave.endDate)}</td><td>{leave.days}</td><td><span className={`hr-status hr-status--${leave.status.toLowerCase().replaceAll(' ', '-')}`}>{leave.status}</span></td></tr>)}</tbody>
          </table></div> : <p className="employee-profile-empty">No leave history in this demo profile.</p>}
        </DetailCard>}

        {activeTab === 'Salary Information' && (canViewSalary
          ? <DetailCard title="Salary information · DEMO DATA">{salary ? <>
            <DetailGrid values={[
              ['Salary method', salary.method],
              ['Basic salary', formatCurrency(salary.basicSalary)],
              ['Gross salary', formatCurrency(salary.grossSalary)],
              ['Net salary', formatCurrency(salary.netSalary)],
              ['Effective date', formatDate(salary.effectiveDate)],
            ]} />
            <div className="employee-profile-compensation">
              <div><h3>Allowances</h3>{salary.allowances.map(item => <p key={item.name}><span>{item.name}</span><strong>{formatCurrency(item.amount)}</strong></p>)}</div>
              <div><h3>Deductions</h3>{salary.deductions.map(item => <p key={item.name}><span>{item.name}</span><strong>{formatCurrency(item.amount)}</strong></p>)}</div>
            </div>
          </> : <p className="employee-profile-empty">No salary data is available for this demo profile.</p>}</DetailCard>
          : <AccessRestricted />)}

        {activeTab === 'Salary Slips' && (canViewSalary
          ? <DetailCard title="Salary slips · DEMO DATA">
            {employee.salarySlips?.length ? <div className="employee-profile-table-wrap"><table className="employee-profile-table">
              <thead><tr><th>Salary month</th><th>Gross salary</th><th>Net salary</th><th>Payment status</th><th>Preview</th></tr></thead>
              <tbody>{employee.salarySlips.map(slip => <tr key={slip.id}>
                <td>{slip.month}</td><td>{formatCurrency(slip.grossSalary)}</td><td>{formatCurrency(slip.netSalary)}</td>
                <td><span className={`hr-status hr-status--${slip.paymentStatus.toLowerCase().replaceAll(' ', '-')}`}>{slip.paymentStatus}</span></td>
                <td><button className="employee-profile-text-button" type="button" onClick={() => setPreviewSlip(slip)}>Preview / Download PDF</button></td>
              </tr>)}</tbody>
            </table></div> : <p className="employee-profile-empty">No salary slips are available.</p>}
          </DetailCard>
          : <AccessRestricted />)}

        {activeTab === 'Documents' && <DetailCard title="Employee documents · DEMO DATA">
          {employee.documents?.length ? <div className="employee-profile-table-wrap"><table className="employee-profile-table">
            <thead><tr><th>Document name</th><th>Document type</th><th>Upload date</th><th>Verification</th><th>Expiry date</th><th>Actions</th></tr></thead>
            <tbody>{employee.documents.map(document => <tr key={document.id}>
              <td><span className="employee-profile-document-name"><FileText size={14} />{document.name}</span></td><td>{document.type}</td><td>{formatDate(document.uploadDate)}</td>
              <td><span className={`hr-status hr-status--${document.verificationStatus.toLowerCase().replaceAll(' ', '-')}`}>{document.verificationStatus}</span></td>
              <td>{formatDate(document.expiryDate)}</td>
              <td><button className="employee-profile-text-button" type="button" onClick={() => setPreviewDocumentId(document.id)}>Preview</button><button className="employee-profile-text-button" type="button" disabled={!document.fileUrl} title={document.fileUrl ? 'Download document' : 'No document file is included in demo data'} onClick={() => document.fileUrl && window.open(document.fileUrl, '_blank', 'noopener,noreferrer')}>Download</button></td>
            </tr>)}</tbody>
          </table></div> : <p className="employee-profile-empty">No document records are available.</p>}
          <p className="employee-profile-footnote">The sample records contain document metadata only; no document binaries are bundled or uploaded.</p>
        </DetailCard>}

        {activeTab === 'Activity History' && <DetailCard title="Activity history · DEMO DATA">
          {employee.activityHistory?.length ? <ol className="employee-profile-timeline">{employee.activityHistory.map(item => <li key={item.id}><i /><div><strong>{item.action}</strong><span>{new Date(item.date).toLocaleString('en-IN')}</span><p>{item.detail}</p></div></li>)}</ol> : <p className="employee-profile-empty">No activity history is available.</p>}
        </DetailCard>}
      </section>

      {previewSlip && <SalarySlipPreview employee={employee} slip={previewSlip} onClose={() => setPreviewSlip(null)} />}
      {selectedDocument && <div className="employee-slip-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setPreviewDocumentId(null) }}>
        <section className="employee-document-preview" role="dialog" aria-modal="true" aria-labelledby="employee-document-preview-title">
          <header><h2 id="employee-document-preview-title">Document preview</h2><button type="button" onClick={() => setPreviewDocumentId(null)} aria-label="Close document preview">×</button></header>
          <FileText size={30} />
          <strong>{selectedDocument.name}</strong>
          <span>{selectedDocument.type} · {selectedDocument.verificationStatus}</span>
          <p>This demo contains document details only. A preview is unavailable until a document file service is connected.</p>
        </section>
      </div>}
    </main>
  )
}
