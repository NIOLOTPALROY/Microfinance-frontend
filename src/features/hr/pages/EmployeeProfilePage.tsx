import { useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  BriefcaseBusiness,
  CalendarDays,
  CreditCard,
  Download,
  LockKeyhole,
  Printer,
  UserRound,
} from 'lucide-react'
import type { EmployeeRecord } from '../types'
import '../styles/employee-profile.css'
import { notifyError, notifySuccess } from '../../../services/notifications'

const tabs = ['Overview', 'Personal Details', 'Employment Details', 'Bank Details', 'Access & Permissions'] as const

type Props = {
  employee: EmployeeRecord
  canEdit: boolean
  canChangeStatus: boolean
  onBack: () => void
  onEdit: () => void
  onStatusChange: (status: 'active' | 'inactive') => Promise<void>
  statusSaving: boolean
}

function initials(employee: EmployeeRecord) {
  return `${employee.firstName.slice(0, 1)}${employee.lastName.slice(0, 1)}`.toUpperCase() || 'E'
}

function formatDate(value: string) {
  if (!value || value === '—') return value || '—'
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function DetailCard({ title, children }: { title: string; children: ReactNode }) {
  return <section className="employee-profile-card"><header><h2>{title}</h2></header>{children}</section>
}

function DetailGrid({ values }: { values: Array<[string, string | number | undefined]> }) {
  return <dl className="employee-profile-grid">{values.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}</dl>
}

function downloadDetails(employee: EmployeeRecord) {
  const details = {
    employeeId: employee.employeeId,
    name: `${employee.firstName} ${employee.lastName}`.trim(),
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
    status: employee.status,
    permissions: employee.permissions ?? [],
  }
  const blob = new Blob([JSON.stringify(details, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${employee.employeeId}-details.json`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

export default function EmployeeProfilePage({
  employee,
  canEdit,
  canChangeStatus,
  onBack,
  onEdit,
  onStatusChange,
  statusSaving,
}: Props) {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]>('Overview')
  const [statusError, setStatusError] = useState('')
  const fullName = `${employee.firstName} ${employee.lastName}`.trim()
  const status = employee.status === 'active' ? 'active' : 'inactive'

  async function toggleStatus() {
    setStatusError('')
    try {
      const nextStatus = status === 'active' ? 'inactive' : 'active'
      await onStatusChange(nextStatus)
      notifySuccess(`Employee ${nextStatus === 'active' ? 'reactivated' : 'deactivated'}.`)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not update employee status.'
      setStatusError(message)
      notifyError(message)
    }
  }

  const personalValues: Array<[string, string]> = [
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
  ]
  const employmentValues: Array<[string, string]> = [
    ['Employee ID', employee.employeeId],
    ['Joining date', formatDate(employee.joiningDate)],
    ['Department', employee.department],
    ['Designation', employee.designation],
    ['Branch', employee.branchName],
    ['Reporting manager', employee.reportingManager],
    ['Employment type', employee.employmentType],
    ['Probation period', employee.probationPeriod],
    ['Employment status', status === 'active' ? 'Active' : 'Inactive'],
  ]
  const bankValues: Array<[string, string]> = [
    ['Bank name', employee.bankName],
    ['Bank branch', employee.bankBranchName],
    ['Account holder', employee.bankAccountHolderName],
    ['Account number', employee.bankAccountNumber],
    ['Account type', employee.bankAccountType],
    ['IFSC code', employee.bankIfscCode],
  ]

  return (
    <main className="hr-page employee-profile-page">
      <div className="employee-profile-topline">
        <button type="button" className="hr-back-button" onClick={onBack}><ArrowLeft size={15} /> All Employees</button>
        <span className="employee-profile-id">{employee.employeeId}</span>
      </div>
      <header className="employee-profile-header">
        <div className="employee-profile-identity">
          <span className="employee-profile-photo employee-profile-photo--initials" aria-label={`${fullName} initials`}>{initials(employee)}</span>
          <div className="employee-profile-name">
            <span className="employee-profile-id">{employee.employeeId}</span>
            <h1>{fullName}</h1>
            <p>{employee.designation || '—'} <i /> {employee.department || '—'}</p>
            <div className="employee-profile-header-meta">
              <span><BriefcaseBusiness size={14} />{employee.branchName || 'Unassigned'}</span>
              <span><CalendarDays size={14} />Joined {formatDate(employee.joiningDate)}</span>
              <span className={`hr-status hr-status--${status}`}>{status === 'active' ? 'Active' : 'Inactive'}</span>
            </div>
          </div>
        </div>
        <div className="employee-profile-actions">
          <button className="hr-secondary-button" type="button" onClick={() => downloadDetails(employee)}><Download size={15} /> Download details</button>
          <button className="hr-secondary-button" type="button" onClick={() => window.print()}><Printer size={15} /> Print profile</button>
          {canChangeStatus && <button className="hr-secondary-button" type="button" onClick={() => void toggleStatus()} disabled={statusSaving}>
            {statusSaving ? 'Saving…' : status === 'active' ? 'Deactivate' : 'Reactivate'}
          </button>}
          {canEdit && <button className="hr-primary-button" type="button" onClick={onEdit}>Edit Profile</button>}
        </div>
      </header>
      <div className="hr-data-notice" role="note">This employee profile is loaded from the employee service.</div>
      {statusError && <div className="hr-form-error" role="alert">{statusError}</div>}

      <nav className="employee-profile-tabs" role="tablist" aria-label="Employee profile sections">
        {tabs.map(tab => <button
          type="button"
          role="tab"
          aria-selected={activeTab === tab}
          className={activeTab === tab ? 'is-active' : ''}
          key={tab}
          onClick={() => setActiveTab(tab)}
        >
          {tab === 'Overview' && <UserRound size={14} />}
          {tab === 'Employment Details' && <CalendarDays size={14} />}
          {tab === 'Bank Details' && <CreditCard size={14} />}
          {tab === 'Access & Permissions' && <LockKeyhole size={14} />}
          {tab}
        </button>)}
      </nav>

      <section className="employee-profile-tab-content" role="tabpanel">
        {activeTab === 'Overview' && (
          <div className="employee-profile-overview">
            <div className="employee-profile-main-column">
              <DetailCard title="Personal information"><DetailGrid values={personalValues.slice(0, 6)} /></DetailCard>
              <DetailCard title="Employment information"><DetailGrid values={employmentValues} /></DetailCard>
            </div>
            <aside className="employee-profile-side-column">
              <DetailCard title="Employee summary"><DetailGrid values={[
                ['Branch', employee.branchName],
                ['Reporting manager', employee.reportingManager],
                ['Status', status === 'active' ? 'Active' : 'Inactive'],
                ['Service since', formatDate(employee.joiningDate)],
              ]} /></DetailCard>
              <DetailCard title="Access permissions">
                {employee.permissions?.length
                  ? <ul className="employee-permission-list">{employee.permissions.map(permission => <li key={permission}>{permission}</li>)}</ul>
                  : <p className="employee-profile-empty">No employee permissions are currently assigned.</p>}
              </DetailCard>
            </aside>
          </div>
        )}

        {activeTab === 'Personal Details' && <DetailCard title="Personal and contact details"><DetailGrid values={personalValues} /></DetailCard>}

        {activeTab === 'Employment Details' && <DetailCard title="Employment information"><DetailGrid values={employmentValues} /></DetailCard>}

        {activeTab === 'Bank Details' && <DetailCard title="Bank information"><DetailGrid values={bankValues} /></DetailCard>}

        {activeTab === 'Access & Permissions' && <DetailCard title="Assigned permissions">
          {employee.permissions?.length
            ? <ul className="employee-permission-list">{employee.permissions.map(permission => <li key={permission}>{permission}</li>)}</ul>
            : <p className="employee-profile-empty">No employee permissions are currently assigned.</p>}
        </DetailCard>}
      </section>
    </main>
  )
}
