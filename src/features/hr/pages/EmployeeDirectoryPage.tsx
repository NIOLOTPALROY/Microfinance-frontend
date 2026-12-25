import { useMemo, useState } from 'react'
import { Download, Eye, Plus, Search, SlidersHorizontal, Users, UserCheck, UserMinus } from 'lucide-react'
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
  const emptyFilters: EmployeeDirectoryFilters = {
    query: '', branchId: '', department: '', designation: '', status: '', joiningDateFrom: '', joiningDateTo: '',
  }
  const [filters, setFilters] = useState(emptyFilters)
  const [expanded, setExpanded] = useState(false)
  const filterCount = Object.entries(filters).filter(([key, value]) => key !== 'query' && value).length
  const activeCount = employees.filter(employee => employee.status === 'active').length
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
        {canAddEmployee && <div className="hr-directory-header-actions"><button className="hr-hero-action" type="button" onClick={onAddEmployee}><Plus size={16} /> Add Employee</button></div>}
      </header>

      {(error || statusError || documentError) && <div className="hr-form-error" role="alert">{error || statusError || documentError}</div>}

      <section className="hr-directory-summary">
        <div><Users /><span>Total employees</span><strong>{loading ? '—' : employees.length}</strong></div>
        <div><UserCheck /><span>Active employees</span><strong>{loading ? '—' : activeCount}</strong></div>
        <div><UserMinus /><span>Inactive employees</span><strong>{loading ? '—' : employees.length - activeCount}</strong></div>
      </section>

      <section className="hr-card hr-directory-card">
        <header className="hr-directory-heading">
          <div><h2>Employee directory</h2><span>{filteredEmployees.length} matching records</span></div>
          <div className="hr-directory-tools">
            <label className="hr-search"><Search size={16} /><input type="search" value={filters.query} onChange={event => updateFilter('query', event.target.value)} placeholder="Search employees" aria-label="Search employees by ID, name, email or mobile" /></label>
            <button className="hr-secondary-button" type="button" aria-expanded={expanded} aria-controls="directory-filters" onClick={() => setExpanded(!expanded)}>
              <SlidersHorizontal size={15} /> Filters{filterCount > 0 && ` (${filterCount})`}
            </button>
            {(filterCount > 0 || filters.query) && <button type="button" className="hr-inline-action" onClick={() => { setFilters(emptyFilters); setPage(1) }}>Clear</button>}
          </div>
        </header>

        <div className="hr-filters" id="directory-filters" hidden={!expanded}>
          <label><span>Branch</span><select value={filters.branchId} onChange={event => updateFilter('branchId', event.target.value)}><option value="">All branches</option>{branchOptions.map(([id, name]) => <option value={id} key={id}>{name || 'Unassigned'}</option>)}</select></label>
          <label><span>Department</span><select value={filters.department} onChange={event => updateFilter('department', event.target.value)}><option value="">All departments</option>{departments.map(value => <option key={value}>{value}</option>)}</select></label>
          <label><span>Designation</span><select value={filters.designation} onChange={event => updateFilter('designation', event.target.value)}><option value="">All designations</option>{designations.map(value => <option key={value}>{value}</option>)}</select></label>
          <label><span>Status</span><select value={filters.status} onChange={event => updateFilter('status', event.target.value)}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
          <label><span>Joined from</span><input type="date" value={filters.joiningDateFrom} onChange={event => updateFilter('joiningDateFrom', event.target.value)} /></label>
          <label><span>Joined to</span><input type="date" value={filters.joiningDateTo} onChange={event => updateFilter('joiningDateTo', event.target.value)} /></label>
        </div>

        <div className="hr-table-scroll">
          <table className="hr-employee-table">
            <thead><tr><th>Employee</th><th>Role / Department</th><th>Branch / Joined</th><th>Mobile</th><th>Letters</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>{visibleEmployees.map(employee => (
              <tr key={employee.id}>
                <td><button className="hr-employee-identity hr-employee-identity--button" type="button" onClick={() => onViewProfile(employee)} aria-label={`Open ${employee.firstName} ${employee.lastName} profile`}><i>{employee.firstName.slice(0, 1)}{employee.lastName.slice(0, 1)}</i><span><strong>{employee.firstName} {employee.lastName}</strong><small>{employee.employeeId}</small></span></button></td>
                <td data-label="Role"><strong>{employee.designation || '—'}</strong><small>{employee.department || '—'}</small></td>
                <td data-label="Branch / Joined">{employee.branchName || 'Unassigned'}<small>{formatDate(employee.joiningDate)}</small></td>
                <td data-label="Mobile">{employee.mobileNumber || '—'}</td>
                <td data-label="Letters">
                  {(['offer', 'joining'] as const).map(type => {
                    const name = type === 'offer' ? 'Offer' : 'Joining'
                    const available = type === 'offer' ? employee.offerLetterAvailable : employee.joiningLetterAvailable
                    const allowed = type === 'offer' ? canDownloadOfferLetters : canDownloadJoiningLetters
                    const opening = downloadingDocument === `${employee.id}:${type}`
                    return available && allowed
                      ? <button key={type} className="hr-letter-link" type="button" disabled={opening} onClick={() => void downloadDocument(employee, type)}>
                          <Download size={13} />{opening ? 'Opening…' : name}
                        </button>
                      : <small key={type}>{name} · {available ? 'Available' : 'Not issued'}</small>
                  })}
                </td>
                <td><span className={`hr-status hr-status--${employee.status}`}>{employee.status === 'active' ? 'Active' : 'Inactive'}</span></td>
                <td><div className="hr-employee-actions">
                  <button className="hr-row-action" type="button" onClick={() => onViewProfile(employee)}><Eye size={14} /> View</button>
                  {canChangeStatus && <button className="hr-row-action" type="button" disabled={savingEmployeeId === employee.id} onClick={() => void toggleStatus(employee)}>
                    {savingEmployeeId === employee.id ? 'Saving…' : employee.status === 'active' ? 'Deactivate' : 'Reactivate'}
                  </button>}
                </div></td>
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
