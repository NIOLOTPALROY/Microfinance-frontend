import { useMemo, useState } from 'react'
import { Eye, Plus, Search, Users } from 'lucide-react'
import type { EmployeeDirectoryFilters, EmployeeRecord } from '../types'

type Props = {
  employees: EmployeeRecord[]
  onAddEmployee: () => void
  onViewProfile: (employee: EmployeeRecord) => void
}

const pageSize = 10

export default function EmployeeDirectoryPage({ employees, onAddEmployee, onViewProfile }: Props) {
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

  const filteredEmployees = useMemo(() => employees.filter(employee => {
    const searchText = `${employee.employeeId} ${employee.firstName} ${employee.lastName} ${employee.mobileNumber}`.toLowerCase()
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
  const visibleEmployees = filteredEmployees.slice((page - 1) * pageSize, page * pageSize)

  function updateFilter<K extends keyof EmployeeDirectoryFilters>(key: K, value: EmployeeDirectoryFilters[K]) {
    setFilters(current => ({ ...current, [key]: value }))
    setPage(1)
  }

  const branchOptions = [...new Map(employees.map(employee => [employee.branchId, employee.branchName]))]
  const departments = [...new Set(employees.map(employee => employee.department))]
  const designations = [...new Set(employees.map(employee => employee.designation))]
  const statuses = [...new Set(employees.map(employee => employee.status))]

  return (
    <main className="hr-page">
      <header className="hr-page-header">
        <div>
          <p>PEOPLE OPERATIONS</p>
          <h1>All Employees</h1>
          <span>Search and manage employee records across your organization.</span>
        </div>
        <div className="hr-directory-header-actions"><span className="hr-demo-badge">DEMO DATA</span><button className="hr-primary-button" type="button" onClick={onAddEmployee}><Plus size={16} /> Add Employee</button></div>
      </header>

      <div className="hr-data-notice" role="status">
        <Users size={17} aria-hidden="true" />
        <span>Showing fictional employee records for frontend review. Changes in this profile demo remain in memory and are not saved to a database.</span>
      </div>

      <section className="hr-directory-summary">
        <div><span>Total employees</span><strong>{employees.length}</strong></div>
        <div><span>Active employees</span><strong>{employees.filter(employee => employee.status.toLowerCase() === 'active').length}</strong></div>
        <div><span>Matching records</span><strong>{filteredEmployees.length}</strong></div>
      </section>

      <section className="hr-card hr-directory-card">
        <header className="hr-directory-heading">
          <div><h2>Employee directory</h2><span>{filteredEmployees.length} matching records</span></div>
          <label className="hr-search"><Search size={16} /><input type="search" value={filters.query} onChange={event => updateFilter('query', event.target.value)} placeholder="Search ID, name or mobile" aria-label="Search employees" /></label>
        </header>

        <div className="hr-filters">
          <label><span>Branch</span><select value={filters.branchId} onChange={event => updateFilter('branchId', event.target.value)}><option value="">All branches</option>{branchOptions.map(([id, name]) => <option value={id} key={id}>{name}</option>)}</select></label>
          <label><span>Department</span><select value={filters.department} onChange={event => updateFilter('department', event.target.value)}><option value="">All departments</option>{departments.map(value => <option key={value}>{value}</option>)}</select></label>
          <label><span>Designation</span><select value={filters.designation} onChange={event => updateFilter('designation', event.target.value)}><option value="">All designations</option>{designations.map(value => <option key={value}>{value}</option>)}</select></label>
          <label><span>Status</span><select value={filters.status} onChange={event => updateFilter('status', event.target.value)}><option value="">All statuses</option>{statuses.map(value => <option key={value}>{value}</option>)}</select></label>
          <label><span>Joined from</span><input type="date" value={filters.joiningDateFrom} onChange={event => updateFilter('joiningDateFrom', event.target.value)} /></label>
          <label><span>Joined to</span><input type="date" value={filters.joiningDateTo} onChange={event => updateFilter('joiningDateTo', event.target.value)} /></label>
        </div>

        <div className="hr-table-scroll">
          <table className="hr-employee-table">
            <thead><tr><th>Employee</th><th>Designation</th><th>Department</th><th>Branch</th><th>Mobile</th><th>Joining date</th><th>Status</th><th><span className="hr-sr-only">Actions</span></th></tr></thead>
            <tbody>{visibleEmployees.map(employee => (
              <tr key={employee.id}>
                <td><button className="hr-employee-identity hr-employee-identity--button" type="button" onClick={() => onViewProfile(employee)} aria-label={`Open ${employee.firstName} ${employee.lastName} profile`}><i>{employee.firstName.slice(0, 1)}{employee.lastName.slice(0, 1)}</i><span><strong>{employee.firstName} {employee.lastName}</strong><small>{employee.employeeId}</small></span></button></td>
                <td>{employee.designation}</td><td>{employee.department}</td><td>{employee.branchName}</td><td>{employee.mobileNumber}</td><td>{employee.joiningDate}</td>
                <td><span className={`hr-status hr-status--${employee.status.toLowerCase().replaceAll(' ', '-')}`}>{employee.status}</span></td>
                <td><button className="hr-row-action" type="button" onClick={() => onViewProfile(employee)}><Eye size={14} /> View</button></td>
              </tr>
            ))}</tbody>
          </table>
          {!visibleEmployees.length && (
            <div className="hr-empty-state">
              <Users size={27} />
              <strong>{employees.length ? 'No matching employees' : 'No employee records available'}</strong>
              <span>{employees.length ? 'Change or clear your filters to see matching employees.' : 'The directory uses clearly labeled frontend-only sample data.'}</span>
              {!employees.length && <button className="hr-primary-button" type="button" onClick={onAddEmployee}><Plus size={15} /> Add Employee</button>}
            </div>
          )}
        </div>

        <footer className="hr-pagination">
          <span>Showing {filteredEmployees.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filteredEmployees.length)} of {filteredEmployees.length}</span>
          <div><button type="button" disabled={page <= 1} onClick={() => setPage(current => current - 1)}>Previous</button><b>{page} / {totalPages}</b><button type="button" disabled={page >= totalPages} onClick={() => setPage(current => current + 1)}>Next</button></div>
        </footer>
      </section>
    </main>
  )
}
