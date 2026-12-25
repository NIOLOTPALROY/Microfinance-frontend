import { printSheet } from '@/printing/printSheet'
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Search,
  ShieldCheck,
  BriefcaseBusiness,
  CalendarDays,
  CreditCard,
  Download,
  LockKeyhole,
  KeyRound,
  Contact,
  Printer,
  UserRound,
} from 'lucide-react'
import type { EmployeeRecord } from '../types'
import '../styles/employee-profile.css'
import EmployeePasswordField from './EmployeePasswordField'
import employeeService from '../services/employeeService'
import { employeePermissionGroups } from '../data/employeePermissionGroups'
import { notifyError, notifySuccess } from '../../../services/notifications'

const permissionDetails = new Map<string, { module: string; label: string }>(
  employeePermissionGroups.flatMap(group => group.permissions.map(permission =>
    [permission.value, { module: group.label, label: permission.label }] as const,
  )),
)

function groupPermissions(permissions: string[]) {
  const modules = new Map<string, { value: string; label: string }[]>()
  for (const value of new Set(permissions)) {
    const { module, label } = permissionDetails.get(value) ?? { module: 'Other', label: value }
    const items = modules.get(module) ?? []
    items.push({ value, label })
    modules.set(module, items)
  }
  return Array.from(modules, ([name, items]) => ({ name, items }))
}

function PermissionDirectory({ groups }: { groups: ReturnType<typeof groupPermissions> }) {
  const [query, setQuery] = useState('')
  const term = query.trim().toLowerCase()
  const matches = groups.map(({ name, items }) => ({
    name,
    items: items.filter(({ value, label }) => `${name} ${label} ${value}`.toLowerCase().includes(term)),
  })).filter(group => group.items.length)

  return (
    <section className="employee-profile-card">
      <header>
        <h2>Assigned permissions</h2>
        {groups.length > 0 && <label className="hr-search">
          <Search size={16} />
          <input type="search" aria-label="Search assigned permissions" placeholder="Search modules or permissions"
            value={query} onChange={event => setQuery(event.target.value)} />
        </label>}
      </header>
      {matches.length ? (
        <div className="employee-access-groups" tabIndex={0} role="region" aria-label="Permissions by module">
          {matches.map(({ name, items }) => (
            <section key={name}>
              <h3>{name}<span>{items.length}</span></h3>
              <ul>
                {items.map(item => <li key={item.value} title={item.value}><Check size={14} />{item.label}</li>)}
              </ul>
            </section>
          ))}
        </div>
      ) : <p className="employee-profile-empty" role="status">{groups.length ? 'No matching permissions.' : 'No permissions assigned.'}</p>}
    </section>
  )
}

const tabs = ['Overview', 'Personal Details', 'Employment Details', 'Bank Details', 'Access & Permissions'] as const

type Props = {
  employee: EmployeeRecord
  canEdit: boolean
  canResetPassword: boolean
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
  canResetPassword,
  canChangeStatus,
  onBack,
  onEdit,
  onStatusChange,
  statusSaving,
}: Props) {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]>('Overview')
  const permissionsTab = useRef<HTMLButtonElement>(null)
  const groups = groupPermissions(employee.permissions ?? [])
  const permissionCount = groups.reduce((total, group) => total + group.items.length, 0)
  function viewPermissions() {
    setActiveTab('Access & Permissions')
    permissionsTab.current?.focus({ preventScroll: true })
    permissionsTab.current?.scrollIntoView({ block: 'start', inline: 'nearest' })
  }

  const [statusError, setStatusError] = useState('')
  const fullName = `${employee.firstName} ${employee.lastName}`.trim()
  const status = employee.status === 'active' ? 'active' : 'inactive'

  const resetDialog = useRef<HTMLDialogElement>(null)
  const [resetting, setResetting] = useState(false)
  const [resetError, setResetError] = useState('')

  async function resetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const password = String(new FormData(event.currentTarget).get('password'))
    setResetting(true)
    setResetError('')
    try {
      await employeeService.resetPassword(employee.id, password)
      resetDialog.current?.close()
      notifySuccess('Password updated for ' + employee.employeeId)
    } catch (error) {
      setResetError(error instanceof Error ? error.message : 'Could not reset password.')
    } finally {
      setResetting(false)
    }
  }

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
        {canResetPassword && <button type="button" className="hr-secondary-button" onClick={() => resetDialog.current?.showModal()}><KeyRound size={15} /> Reset password</button>}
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
          <button className="hr-secondary-button" type="button" onClick={() => void printSheet({ title: fullName, reference: employee.employeeId, content: '.employee-profile-page' })}><Printer size={15} /> Print profile</button>
          {canChangeStatus && <button className="hr-secondary-button" type="button" onClick={() => void toggleStatus()} disabled={statusSaving}>
            {statusSaving ? 'Saving…' : status === 'active' ? 'Deactivate' : 'Reactivate'}
          </button>}
          {canEdit && <button className="hr-primary-button" type="button" onClick={onEdit}>Edit Profile</button>}
        </div>
      </header>
      {canResetPassword && <dialog className="hr-password-dialog" aria-labelledby="hr-reset-title" ref={resetDialog}
        onCancel={event => { if (resetting) event.preventDefault() }}
        onClose={event => { event.currentTarget.querySelector('form')?.reset(); setResetError('') }}>
        <form onSubmit={resetPassword}>
          <h2 id="hr-reset-title">Reset employee password</h2>
          <p>{fullName} · {employee.employeeId}</p>
          <div className="hr-form-grid"><EmployeePasswordField /></div>
          <p>In the Android app, select Agent / Staff and sign in with this employee ID, work email or registered mobile number.</p>
          {resetError && <div className="hr-form-error" role="alert">{resetError}</div>}
          <footer>
            <button className="hr-secondary-button" type="button" disabled={resetting} onClick={() => resetDialog.current?.close()}>Cancel</button>
            <button className="hr-primary-button" type="submit" disabled={resetting}>{resetting ? 'Saving…' : 'Reset password'}</button>
          </footer>
        </form>
      </dialog>}
      {statusError && <div className="hr-form-error" role="alert">{statusError}</div>}

      <nav className="employee-profile-tabs" role="tablist" aria-label="Employee profile sections">
        {tabs.map(tab => <button
          type="button"
          role="tab"
          ref={tab === 'Access & Permissions' ? permissionsTab : undefined}
          aria-selected={activeTab === tab}
          className={activeTab === tab ? 'is-active' : ''}
          key={tab}
          onClick={() => setActiveTab(tab)}
        >
          {tab === 'Overview' && <UserRound size={14} />}
          {tab === 'Personal Details' && <Contact size={14} />}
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
              <section className="employee-profile-card employee-access-summary">
                <header>
                  <h2>Access permissions</h2>
                  {permissionCount > 0 && <button className="hr-inline-action" type="button" onClick={viewPermissions}>
                    View all <ArrowRight size={15} />
                  </button>}
                </header>
                {permissionCount ? (
                  <div className="employee-access-body">
                    <div className="employee-access-totals">
                      <ShieldCheck size={24} />
                      <div><strong>{permissionCount}</strong>{permissionCount === 1 ? 'Permission' : 'Permissions'}</div>
                      <div><strong>{groups.length}</strong>{groups.length === 1 ? 'Module' : 'Modules'}</div>
                    </div>
                    <div className="employee-access-modules">
                      {groups.slice(0, 2).map(group => <span key={group.name} title={group.name}>{group.name}</span>)}
                      {groups.length > 2 && <b>+{groups.length - 2} more</b>}
                    </div>
                  </div>
                ) : <p className="employee-profile-empty">No permissions assigned.</p>}
              </section>
            </aside>
          </div>
        )}

        {activeTab === 'Personal Details' && <DetailCard title="Personal and contact details"><DetailGrid values={personalValues} /></DetailCard>}

        {activeTab === 'Employment Details' && <DetailCard title="Employment information"><DetailGrid values={employmentValues} /></DetailCard>}

        {activeTab === 'Bank Details' && <DetailCard title="Bank information"><DetailGrid values={bankValues} /></DetailCard>}

        {activeTab === 'Access & Permissions' && <PermissionDirectory groups={groups} />}
      </section>
    </main>
  )
}
