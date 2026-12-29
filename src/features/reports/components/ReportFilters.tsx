import { useEffect, useRef, useState } from 'react'
import { CalendarDays, RotateCcw, Search } from 'lucide-react'
import type { ReportFilterConfig, ReportFilterOptions, ReportFilters } from '../types/report'
import './report-components.css'

type Props = {
  filters: ReportFilters
  config: ReportFilterConfig
  options?: ReportFilterOptions
  showToday?: boolean
  onChange: (changes: Partial<ReportFilters>) => void
}

function indiaToday() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' })
}

export default function ReportFiltersBar({ filters, config, options = {}, showToday = false, onChange }: Props) {
  const [searchState, setSearchState] = useState(() => ({
    source: filters.search,
    value: filters.search,
  }))
  const onChangeRef = useRef(onChange)
  const searchTimer = useRef<number | null>(null)
  const isVisible = (key: keyof ReportFilterConfig) => config[key] === true

  if (searchState.source !== filters.search) {
    setSearchState({ source: filters.search, value: filters.search })
  }

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => () => {
    if (searchTimer.current !== null) window.clearTimeout(searchTimer.current)
  }, [])

  function updateSearch(value: string) {
    setSearchState(current => ({ ...current, value }))
    if (searchTimer.current !== null) window.clearTimeout(searchTimer.current)
    searchTimer.current = window.setTimeout(() => {
      onChangeRef.current({ search: value, page: 1 })
      searchTimer.current = null
    }, 350)
  }

  function changeDate(field: 'from' | 'to', value: string) {
    const exitCollectorView = filters.groupBy === 'collector' ? { groupBy: '' as const, sortBy: '' } : {}
    onChange({ [field]: value, page: 1, ...exitCollectorView })
  }

  function resetFilters(today = '') {
    if (searchTimer.current !== null) window.clearTimeout(searchTimer.current)
    searchTimer.current = null
    setSearchState({ source: filters.search, value: '' })
    onChange({
      from: today, to: today, branchId: '', employeeId: '', loanType: '', search: '',
      groupBy: today ? 'collector' : '', page: 1, sortBy: '', sortOrder: 'desc',
    })
  }

  return (
    <section className="reports-filters" aria-label="Report filters">
      {isVisible('from') && <label>
        <span>From date</span>
        <input type="date" value={filters.from} onChange={event => changeDate('from', event.target.value)} />
      </label>}
      {isVisible('to') && <label>
        <span>To date</span>
        <input type="date" value={filters.to} onChange={event => changeDate('to', event.target.value)} />
      </label>}
      {isVisible('branchId') && <label>
        <span>Branch</span>
        <select value={filters.branchId} onChange={event => onChange({ branchId: event.target.value, page: 1 })}>
          <option value="">All branches</option>
          {(options.branches ?? []).map(branch => <option value={branch.id} key={branch.id}>{branch.name}</option>)}
        </select>
      </label>}
      {isVisible('employeeId') && <label>
        <span>Employee / collector</span>
        <select value={filters.employeeId} onChange={event => onChange({ employeeId: event.target.value, page: 1 })}>
          <option value="">All employees</option>
          {(options.employees ?? []).map(employee => <option value={employee.id} key={employee.id}>{employee.name}</option>)}
        </select>
      </label>}
      {isVisible('loanType') && <label>
        <span>Loan type</span>
        <select value={filters.loanType} onChange={event => onChange({ loanType: event.target.value as ReportFilters['loanType'], page: 1 })}>
          <option value="">All loan types</option>
          <option value="Personal">Personal</option>
          <option value="Group">Group</option>
        </select>
      </label>}
      {isVisible('groupBy') && <label>
        <span>Disbursement view</span>
        <select value={filters.groupBy || 'daily'} onChange={event => onChange({ groupBy: event.target.value as ReportFilters['groupBy'], page: 1, sortBy: '' })}>
          <option value="daily">Daily</option>
          <option value="monthly">Monthly</option>
        </select>
      </label>}
      <label className="reports-filters__search">
        <span>Search report rows</span>
        <span className="reports-search-input"><Search size={15} aria-hidden="true" /><input type="search" value={searchState.value} placeholder="Search..." onChange={event => updateSearch(event.target.value)} /></span>
      </label>
      {showToday && (
        <button className="reports-today-button" type="button"
          aria-pressed={filters.groupBy === 'collector' && filters.from === indiaToday() && filters.to === filters.from}
          onClick={() => resetFilters(indiaToday())}>
          <CalendarDays size={15} aria-hidden="true" /> Today
        </button>
      )}
      <button className="reports-reset-button" type="button" onClick={() => resetFilters()}>
        <RotateCcw size={14} /> Reset
      </button>
    </section>
  )
}
