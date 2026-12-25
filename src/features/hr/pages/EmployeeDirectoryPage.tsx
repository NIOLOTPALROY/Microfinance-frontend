import { useMemo, useState } from 'react'
import { Download, Eye, Plus, Search, Users } from 'lucide-react'
import type { EmployeeDirectoryFilters, EmployeeDirectoryRecord } from '../types'
import { notifyError, notifySuccess } from '../../../services/notifications'

type Props = {
  employees: EmployeeDirectoryRecord[]
  loading: boolean
  error: string
  canAddEmployee: boolean
  canChangeStatus: boolean
  canDownloadOfferLetters: boolean
  canDownloadJoiningLetters: boolean
  onAddEmployee: () => void
  onViewProfile: (employee: EmployeeDirectoryRecord) => void
  onSetStatus: (employee: EmployeeDirectoryRecord, status: 'active' | 'inactive') => Promise<void>
  onDownloadDocument: (employeeId: string, type: 'offer' | 'joining') => Promise<string>
}

const pageSize = 10

function formatDate(value: string) {
  if (!value) return '—'
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function EmployeeDirectoryPage({
  employees,
  loading,
  error,
  canAddEmployee,
  canChangeStatus,
  canDownloadOfferLetters,
  canDownloadJoiningLetters,
  onAddEmployee,
  onViewProfile,
  onSetStatus,
  onDownloadDocument,
}: Props) {
  const [filters, setFilters] = useState<EmployeeDirectoryFilters>({
    query: '',
    branchId: '',
    department: '',
    designation: '',
    status: '',
    joiningDateFrom: '',
    joiningDateTo: '',
  })
  const [page, setPage] = useState(1)
  const [savingEmployeeId, setSavingEmployeeId] = useState<string | null>(null)
  const [statusError, setStatusError] = useState('')
  const [downloadingDocument, setDownloadingDocument] = useState<string | null>(null)
  const [documentError, setDocumentError] = useState('')

  const filteredEmployees = useMemo(() => employees.filter(employee => {
    const searchText = `${employee.employeeId} ${employee.firstName} ${employee.lastName} ${employee.mobileNumber} ${employee.email}`.toLowerCase()
    if (filters.query && !searchText.includes(filters.query.trim().toLowerCase())) return false
    if (filters.branchId && employee.branchId !== filters.branchId) return false
    if (filters.department && employee.department !== filters.department) return false
    if (filters.designation && employee.designation !== filters.designation) return false
    if (filters.status && employee.status !== filters.status) return false
    if (filters.joiningDateFrom && employee.joiningDate < filters.joiningDateFrom) return false
    if (filters.joiningDateTo && employee.joiningDate > filters.joiningDateTo) return false
    return true
  }), [employees, filters])

  const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const visibleEmployees = filteredEmployees.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  function updateFilter<K extends keyof EmployeeDirectoryFilters>(key: K, value: EmployeeDirectoryFilters[K]) {
    setFilters(current => ({ ...current, [key]: value }))
    setPage(1)
  }

  async function toggleStatus(employee: EmployeeDirectoryRecord) {
    const status = employee.status === 'active' ? 'inactive' : 'active'
    const action = status === 'inactive' ? 'Deactivate' : 'Reactivate'
    if (!window.confirm(`${action} ${employee.firstName} ${employee.lastName}?`)) return

    setStatusError('')
    setSavingEmployeeId(employee.id)
    try {
      await onSetStatus(employee, status)
      notifySuccess(`Employee ${status === 'active' ? 'reactivated' : 'deactivated'}.`)
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : `Could not ${action.toLowerCase()} this employee.`
      setStatusError(message)
      notifyError(message)
    } finally {
      setSavingEmployeeId(null)
    }
  }

  async function downloadDocument(employee: EmployeeDirectoryRecord, type: 'offer' | 'joining') {
    const popup = window.open('', '_blank')
    if (!popup) {
      const message = 'Allow pop-ups to open employee letters.'
      setDocumentError(message)
      notifyError(message)
      return
    }

    popup.opener = null
    const key = `${employee.id}:${type}`
    setDownloadingDocument(key)
    setDocumentError('')
    try {
      popup.location.href = await onDownloadDocument(employee.id, type)
    } catch (requestError) {
      popup.close()
      const message = requestError instanceof Error ? requestError.message : 'Could not open this employee letter.'
      setDocumentError(message)
      notifyError(message)
    } finally {
      setDownloadingDocument(null)
    }
  }

  const branchOptions = [...new Map(
    employees
      .filter(employee => employee.branchId)
      .map(employee => [employee.branchId, employee.branchName]),
  )]
  const departments = [...new Set(employees.map(employee => employee.department).filter(Boolean))]
  const designations = [...new Set(employees.map(employee => employee.designation).filter(Boolean))]

  return (
    <main className="hr-page">
      <header className="hr-page-header">
        <div>
          <p>PEOPLE OPERATIONS</p>
          <h1>All Employees</h1>
          <span>Search, view, edit, and manage employee accounts.</span>
        </div>
        {canAddEmployee && <div className="hr-directory-header-actions"><button className="hr-primary-button" type="button" onClick={onAddEmployee}><Plus size={16} /> Add Employee</button></div>}
      </header>

      <div className="hr-data-notice" role="status">
        <Users size={17} aria-hidden="true" />
        <span>Employee records are loaded from the server. Select an employee to load the full profile.</span>
      </div>
      {(error || statusError || documentError) && <div className="hr-form-error" role="alert">{error || statusError || documentError}</div>}

      <section className="hr-directory-summary">
        <div><span>Total employees</span><strong>{loading ? '—' : employees.length}</strong></div>
        <div><span>Active employees</span><strong>{loading ? '—' : employees.filter(employee => employee.status === 'active').length}</strong></div>
        <div><span>Matching records</span><strong>{filteredEmployees.length}</strong></div>
      </section>

      <section className="hr-card hr-directory-card">
        <header className="hr-directory-heading">
          <div><h2>Employee directory</h2><span>{filteredEmployees.length} matching records</span></div>
          <label className="hr-search"><Search size={16} /><input type="search" value={filters.query} onChange={event => updateFilter('query', event.target.value)} placeholder="Search ID, name, email or mobile" aria-label="Search employees" /></label>
        </header>

        <div className="hr-filters">
          <label><span>Branch</span><select value={filters.branchId} onChange={event => updateFilter('branchId', event.target.value)}><option value="">All branches</option>{branchOptions.map(([id, name]) => <option value={id} key={id}>{name || 'Unassigned'}</option>)}</select></label>
          <label><span>Department</span><select value={filters.department} onChange={event => updateFilter('department', event.target.value)}><option value="">All departments</option>{departments.map(value => <option key={value}>{value}</option>)}</select></label>
          <label><span>Designation</span><select value={filters.designation} onChange={event => updateFilter('designation', event.target.value)}><option value="">All designations</option>{designations.map(value => <option key={value}>{value}</option>)}</select></label>
          <label><span>Status</span><select value={filters.status} onChange={event => updateFilter('status', event.target.value)}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
          <label><span>Joined from</span><input type="date" value={filters.joiningDateFrom} onChange={event => updateFilter('joiningDateFrom', event.target.value)} /></label>
          <label><span>Joined to</span><input type="date" value={filters.joiningDateTo} onChange={event => updateFilter('joiningDateTo', event.target.value)} /></label>
        </div>

        <div className="hr-table-scroll">
          <table className="hr-employee-table">
            <thead><tr><th>Employee</th><th>Designation</th><th>Department</th><th>Branch</th><th>Mobile</th><th>Joining date</th><th>Offer letter</th><th>Joining letter</th><th>Status</th><th><span className="hr-sr-only">Actions</span></th></tr></thead>
            <tbody>{visibleEmployees.map(employee => (
              <tr key={employee.id}>
                <td><button className="hr-employee-identity hr-employee-identity--button" type="button" onClick={() => onViewProfile(employee)} aria-label={`Open ${employee.firstName} ${employee.lastName} profile`}><i>{employee.firstName.slice(0, 1)}{employee.lastName.slice(0, 1)}</i><span><strong>{employee.firstName} {employee.lastName}</strong><small>{employee.employeeId}</small></span></button></td>
                <td>{employee.designation || '—'}</td><td>{employee.department || '—'}</td><td>{employee.branchName || 'Unassigned'}</td><td>{employee.mobileNumber || '—'}</td><td>{formatDate(employee.joiningDate)}</td>
                <td>{employee.offerLetterAvailable
                  ? canDownloadOfferLetters
                    ? <button className="hr-row-action" type="button" disabled={downloadingDocument === `${employee.id}:offer`} onClick={() => void downloadDocument(employee, 'offer')}><Download size={13} /> {downloadingDocument === `${employee.id}:offer` ? 'Opening…' : 'Download PDF'}</button>
                    : <span>Available</span>
                  : <span className="hr-status hr-status--inactive">Not generated</span>}</td>
                <td>{employee.joiningLetterAvailable
                  ? canDownloadJoiningLetters
                    ? <button className="hr-row-action" type="button" disabled={downloadingDocument === `${employee.id}:joining`} onClick={() => void downloadDocument(employee, 'joining')}><Download size={13} /> {downloadingDocument === `${employee.id}:joining` ? 'Opening…' : 'Download PDF'}</button>
                    : <span>Available</span>
                  : <span className="hr-status hr-status--inactive">Not generated</span>}</td>
                <td><span className={`hr-status hr-status--${employee.status}`}>{employee.status === 'active' ? 'Active' : 'Inactive'}</span></td>
                <td className="hr-employee-actions">
                  <button className="hr-row-action" type="button" onClick={() => onViewProfile(employee)}><Eye size={14} /> View</button>
                  {canChangeStatus && <button className="hr-row-action" type="button" disabled={savingEmployeeId === employee.id} onClick={() => void toggleStatus(employee)}>
                    {savingEmployeeId === employee.id ? 'Saving…' : employee.status === 'active' ? 'Deactivate' : 'Reactivate'}
                  </button>}
                </td>
              </tr>
            ))}</tbody>
          </table>
          {!visibleEmployees.length && (
            <div className="hr-empty-state">
              <Users size={27} />
              <strong>{loading ? 'Loading employees…' : error ? 'Employee list is unavailable' : employees.length ? 'No matching employees' : 'No employee records available'}</strong>
              <span>{error || (employees.length ? 'Change or clear your filters to see matching employees.' : 'Create the first employee account to populate this directory.')}</span>
              {!loading && !error && !employees.length && canAddEmployee && <button className="hr-primary-button" type="button" onClick={onAddEmployee}><Plus size={15} /> Add Employee</button>}
            </div>
          )}
        </div>

        <footer className="hr-pagination">
          <span>Showing {filteredEmployees.length ? (currentPage - 1) * pageSize + 1 : 0}–{Math.min(currentPage * pageSize, filteredEmployees.length)} of {filteredEmployees.length}</span>
          <div><button type="button" disabled={currentPage <= 1} onClick={() => setPage(current => Math.max(1, current - 1))}>Previous</button><b>{currentPage} / {totalPages}</b><button type="button" disabled={currentPage >= totalPages} onClick={() => setPage(current => Math.min(totalPages, current + 1))}>Next</button></div>
        </footer>
      </section>
    </main>
  )
}
