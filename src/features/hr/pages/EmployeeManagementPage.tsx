import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import HRDashboardPage from './HRDashboardPage'
import EmployeeDirectoryPage from './EmployeeDirectoryPage'
import AddEmployeePage from './AddEmployeePage'
import EmployeeProfilePage from './EmployeeProfilePage'
import HrWorkflowPage from './HrWorkflowPage'
import { hrWorkflowPageNames, type HrWorkflowPageName } from '../data/hrWorkflowPages'
import { canAccessDashboardItem } from '../../auth/dashboardPermissions'
import type { EmployeeDirectoryRecord, EmployeeRecord, EmployeeWriteInput } from '../types'
import employeeService from '../services/employeeService'
import memberService, { type MemberBranch } from '../../members/services/memberService'
import {
  CalendarCheck, CalendarDays, ChartColumn, FileBadge, FilePenLine, LayoutDashboard,
  ReceiptText, UserRoundPlus, Users, Wallet,
} from 'lucide-react'
import '../styles/hr-management.css'
import '../styles/hr-workspace.css'

type Props = {
  activePage: string
  onNavigate: (label: string) => void
  permissions: string[]
  isAdmin: boolean
}

const employeeManagementNavigation = [
  ['HR Dashboard', 'Overview', LayoutDashboard],
  ['All Employees', 'Employees', Users],
  ['Add Employee', 'Add employee', UserRoundPlus],
  ['Offer Letters', 'Offers', FilePenLine],
  ['Joining Letters', 'Joining', FileBadge],
  ['Attendance', 'Attendance', CalendarCheck],
  ['Leave Management', 'Leave', CalendarDays],
  ['Salary Management', 'Salaries', Wallet],
  ['Salary Slips', 'Payslips', ReceiptText],
  ['HR Reports', 'Reports', ChartColumn],
] as const

function EmployeeManagementLayout({ activePage, onNavigate, permissions, isAdmin, children }: Props & { children: ReactNode }) {
  const navigation = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const nav = navigation.current
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]')
    if (nav && current) nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2
  }, [activePage])
  const visibleNavigation = employeeManagementNavigation.filter(([label]) =>
    canAccessDashboardItem(label, permissions, isAdmin),
  )

  return (
    <div className="employee-management-workspace">
      <nav ref={navigation} className="employee-management-nav" aria-label="Employee Management">
        {visibleNavigation.map(([label, title, Icon]) => (
          <button
            type="button"
            className={activePage === label ? 'is-active' : ''}
            aria-current={activePage === label ? 'page' : undefined}
            key={label}
            title={label}
            aria-label={label}
            onClick={() => onNavigate(label)}
          >
            <Icon size={16} aria-hidden="true" />{title}
          </button>
        ))}
      </nav>
      {children}
    </div>
  )
}

function isHrWorkflowPage(page: string): page is HrWorkflowPageName {
  return hrWorkflowPageNames.some(pageName => pageName === page)
}

export default function EmployeeManagementPage({ activePage, onNavigate, permissions, isAdmin }: Props) {
  const renderPage = (content: ReactNode) => (
    <EmployeeManagementLayout activePage={activePage} onNavigate={navigateSection} permissions={permissions} isAdmin={isAdmin}>
      {content}
    </EmployeeManagementLayout>
  )
  const canReadEmployees = isAdmin || permissions.includes('employees.read')
  const canReadBranches = isAdmin || permissions.includes('branches.read')
  const canCreateEmployee = canReadEmployees && canReadBranches && (
    isAdmin || (permissions.includes('employees.create') && permissions.includes('employees.permissions.manage'))
  )
  const canEditEmployee = isAdmin || (
    permissions.includes('employees.update')
    && permissions.includes('employees.permissions.manage')
    && permissions.includes('branches.read')
  )
  const canChangeStatus = isAdmin || (
    permissions.includes('employees.update') && permissions.includes('employees.status.manage')
  )
  const [employees, setEmployees] = useState<EmployeeDirectoryRecord[]>([])
  const [branches, setBranches] = useState<MemberBranch[]>([])
  const [branchError, setBranchError] = useState('')
  const [branchesLoading, setBranchesLoading] = useState(true)
  const [directoryLoading, setDirectoryLoading] = useState(true)
  const [directoryError, setDirectoryError] = useState('')
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeRecord | null>(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [statusSaving, setStatusSaving] = useState(false)
  const [internalNavigation, setInternalNavigation] = useState<{ page: string; screen: 'page' | 'profile' | 'edit' }>({
    page: activePage,
    screen: 'page',
  })
  const internalScreen = internalNavigation.page === activePage ? internalNavigation.screen : 'page'
  if (internalNavigation.page !== activePage) {
    setInternalNavigation({ page: activePage, screen: 'page' })
  }

  function navigateSection(page: string) {
    setInternalNavigation({ page, screen: 'page' })
    onNavigate(page)
  }

  useLayoutEffect(() => {
    document.getElementById('employee-management')?.scrollTo({ top: 0 })
  }, [activePage, internalScreen])

  async function loadEmployees() {
    if (!canReadEmployees) return
    setDirectoryLoading(true)
    setDirectoryError('')
    try {
      const result = await employeeService.listEmployees()
      setEmployees(result)
    } catch (error) {
      setDirectoryError(error instanceof Error ? error.message : 'Could not load employee records.')
    } finally {
      setDirectoryLoading(false)
    }
  }

  useEffect(() => {
    if (!canReadEmployees) return
    const controller = new AbortController()
    employeeService.listEmployees(controller.signal)
      .then(result => {
        if (!controller.signal.aborted) setEmployees(result)
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setDirectoryError(error instanceof Error ? error.message : 'Could not load employee records.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setDirectoryLoading(false)
      })
    return () => controller.abort()
  }, [canReadEmployees])

  useEffect(() => {
    if (!canReadBranches) return
    const controller = new AbortController()
    void memberService.listBranches(controller.signal)
      .then(result => {
        if (!controller.signal.aborted) {
          setBranches(result.filter(branch => branch.is_active))
          setBranchError('')
          setBranchesLoading(false)
        }
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setBranchError(error instanceof Error ? error.message : 'Could not load branches.')
          setBranchesLoading(false)
        }
      })
    return () => controller.abort()
  }, [canReadBranches])

  function setInternalScreen(screen: 'page' | 'profile' | 'edit') {
    setInternalNavigation({ page: activePage, screen })
  }

  async function openProfile(employee: EmployeeDirectoryRecord) {
    setProfileError('')
    setProfileLoading(true)
    if (activePage !== 'All Employees') onNavigate('All Employees')
    setInternalNavigation({ page: 'All Employees', screen: 'profile' })
    try {
      const profile = await employeeService.getEmployee(employee.id)
      setSelectedEmployee(profile)
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : 'Could not load employee profile.')
    } finally {
      setProfileLoading(false)
    }
  }

  async function saveEmployee(input: EmployeeWriteInput): Promise<EmployeeRecord> {
    const editing = activePage === 'All Employees' && internalScreen === 'edit' && selectedEmployee
    const employee = editing
      ? await employeeService.updateEmployee(editing.id, input)
      : await employeeService.createEmployee(input)

    if (canReadEmployees) await loadEmployees()
    if (editing) {
      setSelectedEmployee(employee)
      setInternalScreen('profile')
    } else {
      setSelectedEmployee(employee)
      if (canReadEmployees) onNavigate('All Employees')
    }
    return employee
  }

  async function setEmployeeStatus(id: string, status: 'active' | 'inactive') {
    setStatusSaving(true)
    try {
      const updatedEmployee = await employeeService.setEmployeeStatus(id, status)
      setSelectedEmployee(current => current?.id === id ? updatedEmployee : current)
      await loadEmployees()
    } finally {
      setStatusSaving(false)
    }
  }

  const overview = (
    <HRDashboardPage
      employees={employees}
      loading={directoryLoading}
      error={directoryError}
      onViewProfile={openProfile}
      onDirectory={() => navigateSection('All Employees')}
      onAddEmployee={canCreateEmployee ? () => navigateSection('Add Employee') : undefined}
    />
  )

  if (activePage === 'HR Dashboard') return renderPage(overview)

  if (activePage === 'All Employees' && internalScreen === 'profile') {
    if (profileLoading) {
      return renderPage(<main className="hr-page"><div className="hr-data-notice" role="status">Loading employee profile…</div></main>)
    }
    if (profileError || !selectedEmployee) {
      return renderPage(
        <main className="hr-page">
          <button type="button" className="hr-back-button" onClick={() => setInternalScreen('page')}>← All Employees</button>
          <div className="hr-form-error" role="alert">{profileError || 'Employee profile is unavailable.'}</div>
        </main>,
      )
    }
    return renderPage(<EmployeeProfilePage
      employee={selectedEmployee}
      canEdit={canEditEmployee}
      canResetPassword={isAdmin || permissions.includes('employees.update')}
      canChangeStatus={canChangeStatus}
      onBack={() => setInternalScreen('page')}
      onEdit={() => setInternalScreen('edit')}
      onStatusChange={status => setEmployeeStatus(selectedEmployee.id, status)}
      statusSaving={statusSaving}
    />)
  }

  if (activePage === 'All Employees' && internalScreen === 'edit' && selectedEmployee) {
    return renderPage(<AddEmployeePage
      branches={branches}
      branchError={branchError}
      branchesLoading={branchesLoading}
      initialEmployee={selectedEmployee}
      canChangeStatus={canChangeStatus}
      onBack={() => setInternalScreen('profile')}
      onSave={saveEmployee}
    />)
  }

  if (activePage === 'All Employees') {
    return renderPage(<EmployeeDirectoryPage
      employees={employees}
      loading={directoryLoading}
      error={directoryError}
      canAddEmployee={canCreateEmployee}
      canChangeStatus={canChangeStatus}
      canDownloadOfferLetters={isAdmin || permissions.includes('hr.offer_letters.read')}
      canDownloadJoiningLetters={isAdmin || permissions.includes('hr.joining_letters.read')}
      onAddEmployee={() => onNavigate('Add Employee')}
      onViewProfile={employee => { void openProfile(employee) }}
      onSetStatus={(employee, status) => setEmployeeStatus(employee.id, status)}
      onDownloadDocument={(employeeId, type) => employeeService.getEmployeeDocumentDownloadUrl(employeeId, type)}
    />)
  }

  if (activePage === 'Add Employee') {
    return renderPage(<AddEmployeePage
      branches={branches}
      branchError={branchError}
      branchesLoading={branchesLoading}
      onBack={() => onNavigate('All Employees')}
      onSave={saveEmployee}
    />)
  }

  if (isHrWorkflowPage(activePage)) {
    return renderPage(<HrWorkflowPage
      key={activePage}
      activePage={activePage}
      onOpenSalaries={() => navigateSection('Salary Management')}
      employees={employees}
      branches={branches}
      branchError={branchError}
      onViewProfile={openProfile}
    />)
  }

  return renderPage(overview)
}
