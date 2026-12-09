import { useState } from 'react'
import HRDashboardPage from './HRDashboardPage'
import EmployeeDirectoryPage from './EmployeeDirectoryPage'
import AddEmployeePage from './AddEmployeePage'
import EmployeeProfilePage from './EmployeeProfilePage'
import HrWorkflowPage from './HrWorkflowPage'
import { hrWorkflowPageNames, type HrWorkflowPageName } from '../data/demoHrWorkflows'
import type { EmployeeRecord } from '../types'
import { getSessionDemoEmployees, replaceSessionDemoEmployees } from '../data/demoEmployees'
import '../styles/hr-management.css'

type Props = {
  activePage: string
  onNavigate: (label: string) => void
}

function isHrWorkflowPage(page: string): page is HrWorkflowPageName {
  return hrWorkflowPageNames.some(pageName => pageName === page)
}

export default function EmployeeManagementPage({ activePage, onNavigate }: Props) {
  const [employees, setEmployees] = useState<EmployeeRecord[]>(getSessionDemoEmployees)
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null)
  const [internalNavigation, setInternalNavigation] = useState<{ page: string; screen: 'page' | 'profile' | 'edit' }>({
    page: activePage,
    screen: 'page',
  })
  const internalScreen = internalNavigation.page === activePage ? internalNavigation.screen : 'page'
  const [profileNotice, setProfileNotice] = useState('')
  const selectedEmployee = employees.find(employee => employee.id === selectedEmployeeId) ?? null

  function setInternalScreen(screen: 'page' | 'profile' | 'edit') {
    setInternalNavigation({ page: activePage, screen })
  }

  function updateEmployeeRecords(updatedEmployees: EmployeeRecord[]) {
    replaceSessionDemoEmployees(updatedEmployees)
    setEmployees(updatedEmployees)
  }

  function openProfile(employee: EmployeeRecord) {
    setSelectedEmployeeId(employee.id)
    setProfileNotice('')
    setInternalScreen('profile')
  }

  function saveProfileChanges(updatedEmployee: EmployeeRecord) {
    if (!employees.some(employee => employee.id === updatedEmployee.id)) {
      setProfileNotice('This demo employee is no longer available. No profile was changed.')
      setInternalScreen('page')
      return
    }

    const now = new Date().toISOString()
    const updated: EmployeeRecord = {
      ...updatedEmployee,
      activityHistory: [
        {
          id: `demo-edit-${updatedEmployee.id}-${Date.now()}`,
          action: 'Profile updated',
          date: now,
          detail: 'Profile fields updated in this frontend demo session.',
        },
        ...(updatedEmployee.activityHistory ?? []),
      ],
    }
    const updatedEmployees = employees.map(employee => employee.id === updated.id ? updated : employee)
    updateEmployeeRecords(updatedEmployees)
    setSelectedEmployeeId(updated.id)
    setProfileNotice('Profile updated in this demo session only. No database changes were made.')
    setInternalScreen('profile')
  }

  if (activePage === 'HR Dashboard') return <HRDashboardPage employees={employees} />
  if (activePage === 'All Employees' && internalScreen === 'profile' && selectedEmployee) {
    return <EmployeeProfilePage
      employee={selectedEmployee}
      onBack={() => { setProfileNotice(''); setInternalScreen('page') }}
      onEdit={() => setInternalScreen('edit')}
      notice={profileNotice}
    />
  }
  if (activePage === 'All Employees' && internalScreen === 'edit' && selectedEmployee) {
    return <AddEmployeePage
      initialEmployee={selectedEmployee}
      onBack={() => setInternalScreen('profile')}
      onSave={saveProfileChanges}
    />
  }
  if (activePage === 'All Employees') return <EmployeeDirectoryPage
    employees={employees}
    onAddEmployee={() => onNavigate('Add Employee')}
    onViewProfile={openProfile}
  />
  if (activePage === 'Add Employee') return <AddEmployeePage onBack={() => onNavigate('All Employees')} />
  if (isHrWorkflowPage(activePage)) return <HrWorkflowPage
    key={activePage}
    activePage={activePage}
    employees={employees}
    onUpdateEmployees={updateEmployeeRecords}
    onViewProfile={openProfile}
  />
  return <HRDashboardPage employees={employees} />
}
